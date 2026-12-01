import net from 'node:net';
import { Binary } from 'mongodb';
import { describe, expect, it, vi } from 'vitest';
import { getDb } from '../src/database.js';
import { seedPortraits, type CharacterDoc, type CharacterPortraitDoc } from '../src/seed.js';
import { withDatabaseCleanup } from './mocks/database.js';
import { characterIds } from './mocks/seed.js';

describe('database connection recovery', () => {
  it('recovers on the same instance after an initial unreachable database failure', async () => {
    let allowForwarding = false;
    const sockets = new Set<net.Socket>();
    const proxy = net.createServer((clientSocket) => {
      if (!allowForwarding) {
        clientSocket.destroy();
        return;
      }
      const targetSocket = net.connect(27017, '127.0.0.1');
      sockets.add(clientSocket);
      sockets.add(targetSocket);
      clientSocket.pipe(targetSocket);
      targetSocket.pipe(clientSocket);
      const cleanup = () => {
        sockets.delete(clientSocket);
        sockets.delete(targetSocket);
      };
      clientSocket.on('close', cleanup);
      targetSocket.on('close', cleanup);
      targetSocket.on('error', () => clientSocket.destroy());
      clientSocket.on('error', () => targetSocket.destroy());
    });

    await new Promise<void>((resolve) => proxy.listen(0, '127.0.0.1', resolve));
    const { port } = proxy.address() as net.AddressInfo;

    vi.resetModules();
    vi.stubEnv('DATABASE_URL', `mongodb://127.0.0.1:${port}/associacao_hunter_test?serverSelectionTimeoutMS=250`);
    const freshDb = await import('../src/database.js');

    try {
      await expect(freshDb.getDb()).rejects.toThrow();

      allowForwarding = true;
      const db = await freshDb.getDb();
      await expect(db.command({ ping: 1 })).resolves.toMatchObject({ ok: 1 });
    } finally {
      await freshDb.closeDatabase();
      for (const socket of sockets) {
        socket.destroy();
      }
      await new Promise<void>((resolve) => proxy.close(() => resolve()));
    }
  });
});

describe('character_portraits', () => {
  it('holds a JPEG portrait for each seeded character', async () => {
    const db = await getDb();
    const characters = await db.collection<CharacterDoc>('characters').find().toArray();
    const portraits = await db
      .collection<CharacterPortraitDoc>('character_portraits')
      .find({}, { projection: { _id: 1, mimeType: 1 } })
      .toArray();
    const mimeByChar = new Map(portraits.map((p) => [p._id, p.mimeType]));

    expect(characters.map((c) => mimeByChar.get(c._id))).toEqual(Array(9).fill('image/jpeg'));
  });

  it('rejects a MIME type outside JPEG, PNG and WebP', async () => {
    await withDatabaseCleanup(async (database) => {
      await expect(
        database
          .collection('character_portraits')
          .updateOne({ _id: characterIds['Gon'] }, { $set: { mimeType: 'image/gif' } }),
      ).rejects.toMatchObject({ code: 121 });
    });
  });

  it('preserves uploaded portraits when seedPortraits is reapplied', async () => {
    const uploadedBytes = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

    await withDatabaseCleanup(async (database) => {
      await database.collection<CharacterDoc>('characters').insertOne({
        _id: 100,
        firstName: 'Kite',
        lastName: null,
        nicknames: [],
        birthDate: null,
        sex: null,
        isAlive: true,
        birthplaceId: null,
        nenCategories: [],
        affiliations: [],
        arcIds: [],
        abilities: [],
        items: [],
      });
      await database.collection<CharacterPortraitDoc>('character_portraits').insertOne({
        _id: 100,
        content: new Binary(uploadedBytes),
        mimeType: 'image/png',
      });

      await seedPortraits(database);

      const uploaded = await database
        .collection<CharacterPortraitDoc>('character_portraits')
        .findOne({ _id: 100 }, { projection: { _id: 0, content: 1, mimeType: 1 } });
      expect(uploaded?.mimeType).toBe('image/png');
      expect(Buffer.from(uploaded!.content.buffer.subarray(0, uploaded!.content.position))).toEqual(uploadedBytes);

      const total = await database.collection('character_portraits').countDocuments();
      expect(total).toBe(10);
    });
  });
});
