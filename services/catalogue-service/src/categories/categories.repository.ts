import { Injectable } from '@nestjs/common';
import { Database } from '../database/database.js';

export interface Category {
  id: string;
  name: string;
}

@Injectable()
export class CategoriesRepository {
  constructor(private readonly db: Database) {}

  async findAll(): Promise<Category[]> {
    return (await this.db.query<Category>('SELECT id, name FROM categories ORDER BY name')).rows;
  }

  async exists(id: string): Promise<boolean> {
    return (await this.db.query('SELECT 1 FROM categories WHERE id = $1', [id])).rowCount === 1;
  }

  async create(name: string): Promise<Category> {
    return (await this.db.query<Category>('INSERT INTO categories (name) VALUES ($1) RETURNING id, name', [name])).rows[0];
  }

  async rename(id: string, name: string): Promise<Category | undefined> {
    return (
      await this.db.query<Category>('UPDATE categories SET name = $2 WHERE id = $1 RETURNING id, name', [id, name])
    ).rows[0];
  }
}
