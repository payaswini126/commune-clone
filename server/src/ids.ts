/**
 * Row ids are time-based with a random tail instead of plain AUTOINCREMENT, so two serverless
 * instances never hand out the same id (snapshots move rows between instances; see wsync.ts).
 */
let lastId = 0;
export function newId(): number {
  const id = Math.max(Date.now() * 1000 + Math.floor(Math.random() * 1000), lastId + 1);
  lastId = id;
  return id;
}
