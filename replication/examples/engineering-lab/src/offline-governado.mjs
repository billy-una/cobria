export class PoliticaOffline {
  constructor({onlineOnly = []} = {}) { this.onlineOnly = new Set(onlineOnly); }
  classify(operation) { return this.onlineOnly.has(operation) ? 'online-only' : 'offline-safe'; }
  preflight(operations) {
    const blocked = operations.find(item => this.classify(item.type) === 'online-only');
    if (blocked) throw Object.assign(new Error('El lote requiere conexión'), {code: 'ONLINE_REQUIRED', operation: blocked.type});
  }
}

// Cada elemento viaja con la revisión sobre la que se editó (revisionBase) y una clave
// idempotente propia (ENG-028). Al reconectar, el servidor compara la revisión: si otro cambió
// el registro, responde STALE_REVISION y el elemento pasa a `conflicts` para que la persona
// decida; nunca se reintenta a ciegas ni se descarta en silencio.
export class ColaOffline {
  constructor({capacity = 100, ttlMs = 86_400_000, maxAttempts = 5, now = Date.now} = {}) {
    Object.assign(this, {capacity, ttlMs, maxAttempts, now}); this.items = []; this.dead = []; this.conflicts = [];
  }
  enqueue(item) {
    if (typeof item?.claveIdempotencia !== 'string' || !item.claveIdempotencia || !Number.isSafeInteger(item.revisionBase) || item.revisionBase < 0)
      throw Object.assign(new Error('Cada elemento lleva claveIdempotencia y revisionBase'), {code: 'OFFLINE_ITEM_INVALID'});
    if (this.items.some(x => x.claveIdempotencia === item.claveIdempotencia)) return false;
    if (this.items.length >= this.capacity) throw Object.assign(new Error('Cola llena'), {code: 'QUEUE_FULL'});
    this.items.push({...item, createdAt: this.now(), attempts: 0});
    return true;
  }
  async drain(send) {
    const pending = this.items.splice(0);
    for (const item of pending) {
      if (this.now() - item.createdAt > this.ttlMs) { this.dead.push({...item, reason: 'expired'}); continue; }
      try { await send(item); }
      catch (error) {
        if (error?.code === 'STALE_REVISION') { this.conflicts.push({...item, reason: 'conflict', actual: error.actual}); continue; }
        item.attempts += 1;
        if (item.attempts >= this.maxAttempts) this.dead.push({...item, reason: 'attempts-exhausted'});
        else this.items.push(item);
      }
    }
  }
}
