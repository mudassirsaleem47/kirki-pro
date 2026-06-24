import fs from 'fs';
import path from 'path';

const DB_FILE = './db.json';

function readDb() {
  try {
    if (!fs.existsSync(DB_FILE)) {
      fs.writeFileSync(DB_FILE, JSON.stringify({ projects: [], pages: [], symbols: [], forms: [] }, null, 2));
    }
    const data = fs.readFileSync(DB_FILE, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error('Error reading JSON DB file:', error);
    return { projects: [], pages: [], symbols: [], forms: [] };
  }
}

function writeDb(data) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
  } catch (error) {
    console.error('Error writing JSON DB file:', error);
  }
}

function generateId() {
  return Math.random().toString(36).substring(2, 9) + Date.now().toString(36);
}

class Model {
  constructor(collectionName) {
    this.collectionName = collectionName;
  }

  async find(query = {}) {
    const db = readDb();
    const items = db[this.collectionName] || [];
    return items.filter(item => {
      for (let key in query) {
        if (query[key] && typeof query[key] === 'object' && query[key].$in) {
          if (!query[key].$in.includes(item[key])) return false;
        } else if (item[key] !== query[key]) {
          return false;
        }
      }
      return true;
    });
  }

  async findOne(query = {}) {
    const items = await this.find(query);
    return items[0] || null;
  }

  async findById(id) {
    const db = readDb();
    const items = db[this.collectionName] || [];
    // Convert to string in case ObjectId type is passed
    const idStr = String(id);
    return items.find(item => String(item._id) === idStr) || null;
  }

  async create(data) {
    const db = readDb();
    const newItem = { 
      _id: generateId(), 
      ...data, 
      createdAt: new Date(), 
      updatedAt: new Date() 
    };
    db[this.collectionName] = db[this.collectionName] || [];
    db[this.collectionName].push(newItem);
    writeDb(db);
    return newItem;
  }

  async findByIdAndUpdate(id, updateData, options = {}) {
    const db = readDb();
    const items = db[this.collectionName] || [];
    const idStr = String(id);
    const index = items.findIndex(item => String(item._id) === idStr);
    if (index === -1) return null;

    items[index] = { 
      ...items[index], 
      ...updateData, 
      updatedAt: new Date() 
    };
    writeDb(db);
    return items[index];
  }

  async findByIdAndDelete(id) {
    const db = readDb();
    const items = db[this.collectionName] || [];
    const idStr = String(id);
    const filtered = items.filter(item => String(item._id) !== idStr);
    db[this.collectionName] = filtered;
    writeDb(db);
    return true;
  }
}

export const Project = new Model('projects');
export const Page = new Model('pages');
export const Symbol = new Model('symbols');
export const Form = new Model('forms');
