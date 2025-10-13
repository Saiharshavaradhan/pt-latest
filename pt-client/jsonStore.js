// jsonStore.js
import fs from "fs";
import path from "path";

const DB_FILE = path.resolve("./db.json");

function loadDB() {
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify({}), "utf-8");
  }
  return JSON.parse(fs.readFileSync(DB_FILE, "utf-8"));
}

function saveDB(db) {
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), "utf-8");
}

function createId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

export class JsonDB {
  constructor() {
    this.db = loadDB();
  }

  collection(name) {
    if (!this.db[name]) {
      this.db[name] = [];
      saveDB(this.db);
    }

    return {
      insert: (doc) => {
        const newDoc = { _id: createId(), ...doc };
        this.db[name].push(newDoc);
        saveDB(this.db);
        return newDoc;
      },

      find: (query = {}) => {
        return this.db[name].filter((doc) =>
          Object.keys(query).every((key) => doc[key] === query[key])
        );
      },

      update: (query, updateFields) => {
        let count = 0;
        this.db[name] = this.db[name].map((doc) => {
          if (Object.keys(query).every((key) => doc[key] === query[key])) {
            count++;
            return { ...doc, ...updateFields };
          }
          return doc;
        });
        saveDB(this.db);
        return count;
      },

      delete: (query) => {
        const before = this.db[name].length;
        this.db[name] = this.db[name].filter(
          (doc) => !Object.keys(query).every((key) => doc[key] === query[key])
        );
        saveDB(this.db);
        return before - this.db[name].length;
      },
    };
  }
}
