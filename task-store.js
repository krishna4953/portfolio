import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  setDoc,
  writeBatch
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import { db } from "./firebase.js";

function requireDatabase() {
  if (!db) throw new Error("Firebase is not configured.");
}

function userDocument(uid) {
  requireDatabase();
  if (!uid) throw new Error("A signed-in user is required.");
  return doc(db, "users", uid);
}

function taskCollection(uid) {
  return collection(userDocument(uid), "tasks");
}

function taskDocument(uid, taskId) {
  if (typeof taskId !== "string" || !taskId || taskId.length > 128 ||
      taskId.includes("/") || taskId === "." || taskId === "..") {
    throw new Error("Task id is invalid.");
  }
  return doc(taskCollection(uid), taskId);
}

export async function listUserTasks(uid) {
  const snapshot = await getDocs(taskCollection(uid));
  return snapshot.docs.map((taskDocument) => ({
    id: taskDocument.id,
    ...taskDocument.data()
  }));
}

export async function upsertUserTask(uid, task) {
  const { id, ...data } = task;
  if (!id) throw new Error("Task id is required.");
  await setDoc(taskDocument(uid, id), data);
}

export async function upsertUserTasks(uid, tasks) {
  const collectionRef = taskCollection(uid);
  for (let offset = 0; offset < tasks.length; offset += 450) {
    const batch = writeBatch(db);
    tasks.slice(offset, offset + 450).forEach(({ id, ...data }) => {
      if (typeof id !== "string" || !id) throw new Error("Every task needs an id.");
      if (id.length > 128 || id.includes("/") || id === "." || id === "..") throw new Error("Task id is invalid.");
      batch.set(doc(collectionRef, id), data);
    });
    await batch.commit();
  }
}

export async function deleteUserTask(uid, taskId) {
  await deleteDoc(taskDocument(uid, taskId));
}

export async function deleteAllUserTasks(uid) {
  const collectionRef = taskCollection(uid);
  const snapshot = await getDocs(collectionRef);
  const documents = snapshot.docs;
  for (let offset = 0; offset < documents.length; offset += 450) {
    const batch = writeBatch(db);
    documents.slice(offset, offset + 450).forEach((taskDocument) => batch.delete(taskDocument.ref));
    await batch.commit();
  }
}

export async function getUserProfile(uid) {
  const snapshot = await getDoc(userDocument(uid));
  return snapshot.exists() ? snapshot.data() : null;
}

export async function saveUserProfile(uid, profile) {
  await setDoc(userDocument(uid), {
    name: profile.name,
    email: profile.email,
    role: profile.role,
    team: profile.team
  }, { merge: true });
}
