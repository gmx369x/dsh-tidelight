// Modified for TideLight v1.0.0, 2026-12-25: English text and interface changes. See NOTICE.
// DSH host integration updated 2026-12-14 for authenticated 0.3 routes. See NOTICE.
import { readFile } from 'node:fs/promises';
import { BlockAssembler, createUserMessage } from '@deepseek-ai/dsh-llm';

export const name = 'dsh-tidelight';
export const inject = ['connection', 'webServer', 'llm'];

const instructions = {
  translate: 'Translate the supplied visible text into fluent English. Preserve code, filenames, identifiers and Markdown. Return only the translation.',
  title: 'Translate this conversation title into concise English. Output only the translated title.',
  chat: 'Answer the last user in the supplied conversation. This is a text-only side conversation. You have no access to files or tools. Use the user’s language.'
};

function respond(res, status, value) {
  res.writeHead(status, {'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store'});
  res.end(JSON.stringify(value));
}

// DSH 0.3 authenticates routes before dispatch. 0.2 exposes the check on Connection.
function allowed(ctx, req, peer) {
  return peer ? peer.principal.kind === 'owner' :
    typeof ctx.connection.requestRejection === 'function' && ctx.connection.requestRejection(req) === undefined;
}

export function apply(ctx) {
  ctx.effect(() => ctx.webServer.register({
    kind: 'exact', path: '/' + name + '/model', auth: 'required',
    async handler(req, res, peer) {
      if (!allowed(ctx, req, peer)) return respond(res, 403, {error:'This request is not authorised by DSH'});
      if (req.method !== 'POST') return respond(res, 405, {error:'Use POST'});
      if (!req.headers['content-type']?.startsWith('application/json')) return respond(res, 415, {error:'JSON is required'});
      const abort = new AbortController();
      const cancel = () => abort.abort();
      res.on('close', cancel);
      try {
        const chunks = [];
        let bytes = 0;
        for await (const chunk of req) {
          bytes += chunk.length;
          if (bytes > 256 * 1024) return respond(res, 413, {error:'The text is too long. Choose a shorter part.'});
          chunks.push(Buffer.from(chunk));
        }
        let body;
        try { body = JSON.parse(Buffer.concat(chunks).toString('utf8')); }
        catch { return respond(res, 400, {error:'Invalid JSON'}); }
        if (!body || !Object.hasOwn(instructions, body.task) || typeof body.text !== 'string' || !body.text.trim()
            || typeof body.provider !== 'string' || !body.provider || typeof body.model !== 'string' || !body.model) {
          return respond(res, 400, {error:'Choose a model and provide text first'});
        }
        const assembler = new BlockAssembler();
        for await (const chunk of ctx.llm.stream({
          provider: body.provider, model: body.model, system: instructions[body.task],
          messages: [createUserMessage({content:[{type:'text', text:body.text}], source:{kind:'plugin:'+name}})],
          signal: AbortSignal.any([abort.signal, AbortSignal.timeout(180000)])
        })) assembler.push(chunk);
        const answer = assembler.blocks().filter(b => b.type === 'text').map(b => b.text).join('').trim();
        if (!answer) throw new Error('The model returned no text');
        respond(res, 200, {text:answer});
      } catch (error) {
        if (!res.destroyed && !res.writableEnded) respond(res, 502, {error:error.message || 'The model request failed'});
      } finally { res.off('close', cancel); }
    }
  }), 'Prism: model actions');
  // The opening film, read from this package's own folder. The path is fixed, so no other file can be asked for.
  ctx.effect(() => ctx.webServer.register({
    kind: 'exact', path: '/' + name + '/whale-night.mp4', auth: 'required',
    async handler(req, res, peer) {
      if (!allowed(ctx, req, peer)) return respond(res, 403, {error:'This request is not authorised by DSH'});
      if (req.method !== 'GET') return respond(res, 405, {error:'Use GET'});
      try {
        const film = await readFile(new URL('../assets/whale-night.mp4', import.meta.url));
        res.writeHead(200, {'content-type':'video/mp4', 'content-length':film.length, 'cache-control':'no-store', 'x-content-type-options':'nosniff'});
        res.end(film);
      } catch { if (!res.headersSent) respond(res, 404, {error:'The opening film is missing'}); }
    }
  }), 'TideLight: opening film');
}
