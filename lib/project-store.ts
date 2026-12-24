import type { Project } from "./portfolio";
function database(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("qianhang.projects", 1);
    req.onupgradeneeded = () =>
      req.result.createObjectStore("projects", { keyPath: "id" });
    req.onerror = () => reject(Error("浏览器无法打开项目库，请检查存储权限。"));
    req.onsuccess = () => resolve(req.result);
  });
}
export async function readProjects(): Promise<Project[]> {
  const db = await database();
  return new Promise((resolve, reject) => {
    const r = db.transaction("projects").objectStore("projects").getAll();
    r.onsuccess = () =>
      resolve(r.result.sort((a, b) => b.updated.localeCompare(a.updated)));
    r.onerror = () => reject(Error("读取本地项目失败"));
    db.close();
  });
}
export async function writeProject(project: Project): Promise<Project> {
  const db = await database();
  const next = {
    ...project,
    updated: new Date().toISOString(),
    revision: project.revision + 1,
  };
  return new Promise((resolve, reject) => {
    const tx = db.transaction("projects", "readwrite");
    const store = tx.objectStore("projects");
    const read = store.get(project.id);
    let conflict = false;
    read.onsuccess = () => {
      if ((read.result?.revision ?? 0) !== project.revision) {
        conflict = true;
        tx.abort();
        return;
      }
      store.put(next);
    };
    tx.oncomplete = () => resolve(next);
    tx.onabort = () =>
      reject(
        Error(
          conflict
            ? "另一窗口已更新项目。请先复制未保存内容，再刷新查看最新版本。"
            : "未保存，请检查浏览器可用空间。",
        ),
      );
    db.close();
  });
}
