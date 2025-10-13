import React, { createContext, useContext, useState, useCallback } from "react";

const JsonStoreContext = createContext(null);

function createId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

export function JsonStoreProvider({ children }) {
  const [db, setDb] = useState({});

  const collection = useCallback(
    (name) => {
      if (!db[name]) {
        setDb((prev) => ({ ...prev, [name]: [] }));
      }

      const getDocs = () => db[name] || [];

      return {
        insert: (doc) => {
          const newDoc = { _id: createId(), ...doc };
          setDb((prev) => ({
            ...prev,
            [name]: [...(prev[name] || []), newDoc],
          }));
          return newDoc;
        },

        find: (query = {}) => {
          return getDocs().filter((doc) =>
            Object.keys(query).every((key) => doc[key] === query[key])
          );
        },

        getOne: (_id) => {
          return getDocs().find((doc) => doc._id === _id) || null;
        },

        getAll: () => {
          return [...getDocs()]; // return a shallow copy
        },

        update: (query, updateFields) => {
          let count = 0;
          setDb((prev) => {
            const updated = (prev[name] || []).map((doc) => {
              if (Object.keys(query).every((key) => doc[key] === query[key])) {
                count++;
                return { ...doc, ...updateFields };
              }
              return doc;
            });
            return { ...prev, [name]: updated };
          });
          return count;
        },

        delete: (query) => {
          let deletedCount = 0;
          setDb((prev) => {
            const before = (prev[name] || []).length;
            const afterArr = (prev[name] || []).filter(
              (doc) =>
                !Object.keys(query).every((key) => doc[key] === query[key])
            );
            deletedCount = before - afterArr.length;
            return { ...prev, [name]: afterArr };
          });
          return deletedCount;
        },
      };
    },
    [db]
  );

  return (
    <JsonStoreContext.Provider value={{ collection, db }}>
      {children}
    </JsonStoreContext.Provider>
  );
}

export function useJsonStore() {
  return useContext(JsonStoreContext);
}
