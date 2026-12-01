import { afterAll } from 'vitest';
import { closeDatabase } from '../src/database.js';

afterAll(() => closeDatabase());
