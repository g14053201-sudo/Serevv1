import dgram from "node:dgram";

export type A2SInfo = {
  name: string;
  map: string;
  folder: string;
  game: string;
  players: number;
  maxPlayers: number;
  bots: number;
  pingMs: number;
};

const HEADER = Buffer.from([0xff, 0xff, 0xff, 0xff]);
const QUERY = Buffer.concat([HEADER, Buffer.from("TSource Engine Query\0", "binary")]);

function readCString(buf: Buffer, offset: number): [string, number] {
  const end = buf.indexOf(0, offset);
  const stop = end === -1 ? buf.length : end;
  return [buf.toString("utf8", offset, stop), stop + 1];
}

function parseInfo(buf: Buffer, pingMs: number): A2SInfo {
  let o = 5; // header(4) + type(1)
  o += 1; // protocol
  let name: string, map: string, folder: string, game: string;
  [name, o] = readCString(buf, o);
  [map, o] = readCString(buf, o);
  [folder, o] = readCString(buf, o);
  [game, o] = readCString(buf, o);
  o += 2; // app id
  const players = buf.readUInt8(o);
  const maxPlayers = buf.readUInt8(o + 1);
  const bots = buf.readUInt8(o + 2);
  return { name, map, folder, game, players, maxPlayers, bots, pingMs };
}

/** Steam A2S_INFO запрос к query-порту выделенного сервера ETS2. */
export function queryA2S(host: string, port: number, timeoutMs = 3000): Promise<A2SInfo> {
  return new Promise((resolve, reject) => {
    const socket = dgram.createSocket("udp4");
    const started = Date.now();
    let done = false;

    const finish = (err: Error | null, info?: A2SInfo) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      try {
        socket.close();
      } catch {}
      if (err) reject(err);
      else resolve(info!);
    };

    const timer = setTimeout(() => finish(new Error("timeout")), timeoutMs);

    socket.on("error", (e) => finish(e));
    socket.on("message", (msg) => {
      if (msg.length < 5) return;
      const type = msg.readUInt8(4);
      if (type === 0x41 && msg.length >= 9) {
        // challenge: повторяем запрос с токеном
        const challenge = msg.subarray(5, 9);
        socket.send(Buffer.concat([QUERY, challenge]), port, host);
        return;
      }
      if (type === 0x49) {
        try {
          finish(null, parseInfo(msg, Date.now() - started));
        } catch (e) {
          finish(e as Error);
        }
      }
    });

    socket.send(QUERY, port, host, (err) => {
      if (err) finish(err);
    });
  });
}
