// FAKE SUPABASE for the tests (tests/run.ps1 serves it instead of lib/supabase.js).
// The "cloud" is a JSON file on the test server (/__cloud), shared by the two
// "devices" of a test (two web addresses = two separate browsers).
// It imitates the rules of supabase-sharing.sql: if you change a rule there,
// change it here too, or the tests will not notice the difference.
(() => {
  const load = () => {
    const x = new XMLHttpRequest(); x.open('GET', '/__cloud?t=' + Date.now() + Math.random(), false); x.send();
    const c = x.responseText ? JSON.parse(x.responseText) : {};
    return { items: [], members: [], invitations: [], comments: [], reaction_shares: [], reports: [], profiles: [], feedback: [], flags: [], files: {}, clock: 0, ...c };
  };
  const save = (c) => { const x = new XMLHttpRequest(); x.open('PUT', '/__cloud', false); x.send(JSON.stringify(c)); };
  const clone = (v) => JSON.parse(JSON.stringify(v));
  let session = JSON.parse(localStorage.getItem('mock-session') || 'null');
  const listeners = [];
  window.__mockLog = [];
  const deny = { code: '42501', message: 'new row violates row-level security policy (mock)' };

  function helpers(c, uid, email = '') {
    const nbOf = r => r.kind === 'notebook' ? r.id : (r.data?.notebookId ?? null);
    const role = nb => c.members.find(m => m.notebook_id === nb && m.user_id === uid)?.role ?? null;
    const shared = nb => c.members.some(m => m.notebook_id === nb);
    const canWrite = nb => nb == null ? true
      : shared(nb) ? ['owner', 'member'].includes(role(nb))
      : !c.items.some(x => x.kind === 'notebook' && x.id === nb && x.user_id !== uid);
    // (v0.20) a bottle of the inventory of a group: owner and member write
    // it, whoever wrote it down first (supabase-group-inventory.sql)
    const groupBottle = r => r.kind === 'inventory' && nbOf(r) != null && shared(nbOf(r))
      && ['owner', 'member'].includes(role(nbOf(r)));
    const maySave = r => groupBottle(r) ? true : r.kind === 'notebook'
      ? (r.user_id === uid && (!shared(r.id) || role(r.id) === 'owner'))
      // (v0.14) the owner of the notebook only for a person who is or was in it
      : ((r.user_id === uid && canWrite(nbOf(r))) || (role(nbOf(r)) === 'owner'
        && (c.members.some(m => m.notebook_id === nbOf(r) && m.user_id === r.user_id)
          || c.items.some(x => x.user_id === r.user_id && x.kind === r.kind && x.id === r.id && nbOf(x) === nbOf(r)))));
    const sharedWithMe = r => r.kind === 'experiment' && c.reaction_shares.some(s => s.experiment_id === r.id && s.owner_id === r.user_id && s.email === email);
    const readable = r => role(nbOf(r)) != null || (r.user_id === uid && !shared(nbOf(r))) || sharedWithMe(r);
    const canShare = (exp, owner) => c.items.some(i => i.kind === 'experiment' && i.id === exp && i.user_id === owner && !i.deleted && (owner === uid || role(nbOf(i)) === 'owner'));
    const seesReaction = (exp, owner) => c.items.some(i => i.kind === 'experiment' && i.id === exp && i.user_id === owner && readable(i));
    // Public reaction (v0.13): status done, in a notebook with visibility public
    const isPublic = (exp, owner) => c.items.some(i => i.kind === 'experiment' && i.id === exp && i.user_id === owner && !i.deleted && i.data?.status === 'done'
      && c.items.some(n => n.kind === 'notebook' && n.id === nbOf(i) && n.user_id === i.user_id && !n.deleted && n.data?.visibility === 'public'));
    return { nbOf, role, shared, canWrite, maySave, groupBottle, readable, canShare, seesReaction, isPublic };
  }

  function run(table, s) {
    const c = load();
    const uid = session?.user.id;
    const email = (session?.user.email || '').toLowerCase();
    if ((localStorage.getItem('mock-nosharing') && table !== 'items') || (localStorage.getItem('mock-noreports') && ['reaction_shares', 'reports', 'profiles'].includes(table)) || (localStorage.getItem('mock-nodiscover') && table === 'profiles')) {
      return { data: null, error: { code: 'PGRST205', message: 'Could not find the table' } };
    }
    // feedback: anybody may write, also without an account (supabase-feedback.sql)
    if (!uid && !(table === 'feedback' && s.op === 'insert')) return { data: null, error: deny };
    const H = helpers(c, uid, email);
    const value = (r, col) => (col === 'notebook_id' && table === 'items') ? H.nbOf(r) : r[col];
    const visible = {
      items: r => H.readable(r),
      members: r => H.role(r.notebook_id) != null,
      invitations: r => H.role(r.notebook_id) === 'owner' || r.email === email,
      comments: r => H.role(r.notebook_id) != null,
      reaction_shares: r => r.email === email || H.canShare(r.experiment_id, r.owner_id),
      reports: r => H.seesReaction(r.experiment_id, r.author_id) || H.isPublic(r.experiment_id, r.author_id),
      profiles: () => true,
      feedback: () => false, // nobody reads them from the app
      flags: () => false,    // (v0.22) nor the reports of content
    }[table];
    const matches = r => visible(r) && s.filters.every(f => f(r, value));
    const rows = c[table];
    window.__mockLog.push(`${table} ${s.op}`);
    if (table === 'reports' && s.op === 'select' && s.columns.includes('*')) return { data: null, error: { code: '42501', message: 'permission denied for column email (mock)' } };
    if (table === 'profiles' && s.op === 'upsert') {
      for (const p of s.payload) {
        if (p.user_id !== uid || !(p.display_name?.length >= 2)) return { error: deny };
        // (v0.14) the server writes the domain of the confirmed e-mail (not the person)
        const domain = email.split('@')[1];
        const free = ['gmail.com', 'hotmail.com', 'outlook.com', 'yahoo.com', 'icloud.com'];
        c.profiles = c.profiles.filter(x => x.user_id !== uid).concat([{ ...clone(p), email_domain: free.includes(domain) ? null : domain }]);
      }
      save(c);
      return { data: null, error: null };
    }

    if (s.op === 'select') {
      const data = rows.filter(matches)
        .sort((a, b) => (a.updated_at || a.created_at || '').localeCompare(b.updated_at || b.created_at || ''))
        .slice(s.from, s.to + 1);
      return { data: clone(data), error: null };
    }

    if (table === 'items' && s.op === 'upsert') {
      for (const row of s.payload) { // all or nothing, like one SQL statement
        if (row.kind === 'notebook' && rows.some(x => x.kind === 'notebook' && x.id === row.id && x.user_id !== row.user_id)) {
          return { error: { code: '23505', message: 'duplicate notebook id' } };
        }
        const existing = rows.find(x => x.user_id === row.user_id && x.kind === row.kind && x.id === row.id);
        if (existing && !(H.readable(existing) && (existing.user_id === uid || H.role(H.nbOf(existing)) === 'owner' || H.groupBottle(existing)))) return { error: deny };
        if (!H.maySave(row)) return { error: deny };
      }
      for (const row of s.payload) {
        c.clock++;
        const updated = { ...clone(row), updated_at: new Date(Date.UTC(2026, 0, 1) + c.clock * 1000).toISOString() };
        const i = rows.findIndex(x => x.user_id === row.user_id && x.kind === row.kind && x.id === row.id);
        if (i >= 0) rows[i] = updated; else rows.push(updated);
      }
      save(c);
      return { data: null, error: null };
    }

    if (s.op === 'insert') {
      for (const p of s.payload) {
        if (table === 'invitations') {
          if (H.role(p.notebook_id) !== 'owner') return { error: deny };
          if (rows.some(i => i.notebook_id === p.notebook_id && i.email === p.email)) return { error: { code: '23505', message: 'duplicate key' } };
          rows.push({ ...p, invited_by: email, created_at: new Date().toISOString() });
        } else if (table === 'comments') {
          const experimentThere = c.items.some(i => i.kind === 'experiment' && i.id === p.experiment_id && H.nbOf(i) === p.notebook_id);
          if (H.role(p.notebook_id) == null || !experimentThere) return { error: deny };
          rows.push({ id: crypto.randomUUID(), user_id: uid, email: session.user.email, resolved: false, created_at: new Date().toISOString(), ...p });
        } else if (table === 'reaction_shares') {
          if (!H.canShare(p.experiment_id, p.owner_id)) return { error: deny };
          if (rows.some(s => s.experiment_id === p.experiment_id && s.owner_id === p.owner_id && s.email === p.email)) return { error: { code: '23505', message: 'duplicate key' } };
          rows.push({ ...p, shared_by: email, created_at: new Date().toISOString() });
        } else if (table === 'reports') {
          if (p.author_id === uid || !c.items.some(i => i.kind === 'experiment' && i.id === p.experiment_id && i.user_id === p.author_id && !i.deleted && (H.readable(i) || H.isPublic(i.id, i.user_id)))) return { error: deny };
          if (rows.some(r => r.experiment_id === p.experiment_id && r.author_id === p.author_id && r.user_id === uid)) return { error: { code: '23505', message: 'duplicate key (mock)' } };
          // (v0.14) at most 20 reports per person and day
          if (rows.filter(r => r.user_id === uid && Date.now() - new Date(r.created_at) < 864e5).length >= 20) return { error: { code: 'P0001', message: 'daily limit reached (20 per day)' } };
          rows.push({ id: crypto.randomUUID(), user_id: uid, email: session.user.email, reply: null, replied_at: null, created_at: new Date().toISOString(), ...p });
        } else if (table === 'feedback') {
          // supabase-feedback.sql: anybody may write, nobody may read from
          // the app; at most 20 messages per day and person
          if (!p.message || p.message.trim().length < 5 || p.message.length > 4000) {
            return { error: { code: '23514', message: 'violates check constraint' } };
          }
          if (rows.filter(r => r.user_id === uid && Date.now() - new Date(r.created_at) < 864e5).length >= 20) {
            return { error: { code: 'P0001', message: 'daily limit reached (20 messages per day)' } };
          }
          rows.push({ id: crypto.randomUUID(), user_id: uid, handled: false, created_at: new Date().toISOString(), ...p });
        } else if (table === 'flags') {
          // (v0.22) supabase-sharing.sql, moderation: a public reaction or a
          // person with a profile; nobody reports himself; one per thing;
          // 20 per day; "verdict" is not written from the app
          const exp = p.experiment_id ?? '';
          const target = exp ? H.isPublic(exp, p.owner_id) : c.profiles.some(x => x.user_id === p.owner_id);
          if (p.owner_id === uid || !target || 'verdict' in p || 'user_id' in p) return { error: deny };
          if (!['spam', 'offensive', 'dangerous', 'copyright', 'personal', 'other'].includes(p.reason)) return { error: { code: '23514', message: 'violates check constraint' } };
          if (rows.some(r => r.user_id === uid && r.owner_id === p.owner_id && r.experiment_id === exp)) return { error: { code: '23505', message: 'duplicate key (mock)' } };
          if (rows.filter(r => r.user_id === uid && Date.now() - new Date(r.created_at) < 864e5).length >= 20) return { error: { code: 'P0001', message: 'daily limit reached (20 per day)' } };
          rows.push({ id: rows.length + 1, user_id: uid, verdict: null, created_at: new Date().toISOString(), ...p, experiment_id: exp });
        } else {
          return { error: deny };
        }
      }
      save(c);
      return { data: null, error: null };
    }

    if (s.op === 'update') {
      const allowed = {
        members: r => H.role(r.notebook_id) === 'owner' && r.role !== 'owner' && ['member', 'reader'].includes(s.payload.role),
        comments: r => H.role(r.notebook_id) === 'owner' || c.items.some(i => i.kind === 'experiment' && i.id === r.experiment_id && i.user_id === uid),
        reports: r => r.author_id === uid,
      }[table] ?? (() => false);
      for (const r of rows) if (matches(r) && allowed(r)) Object.assign(r, s.payload);
      save(c);
      return { data: null, error: null };
    }

    if (s.op === 'delete') {
      const allowed = {
        members: r => r.role !== 'owner' && (H.role(r.notebook_id) === 'owner' || r.user_id === uid),
        invitations: r => H.role(r.notebook_id) === 'owner' || r.email === email,
        comments: r => r.user_id === uid,
        items: r => r.user_id === uid,
        reaction_shares: r => r.email === email || H.canShare(r.experiment_id, r.owner_id),
        reports: r => r.user_id === uid,
      }[table];
      c[table] = rows.filter(r => !(matches(r) && allowed(r)));
      save(c);
      return { data: null, error: null };
    }
    return { data: null, error: { message: 'mock: unsupported ' + s.op } };
  }

  function from(table) {
    const s = { filters: [], from: 0, to: 1e9, op: 'select', payload: null, columns: '*' };
    const b = {
      select(cols = '*') { s.columns = cols; return b; },
      order() { return b; },
      range(a, z) { s.from = a; s.to = z; return b; },
      gte(col, v) { s.filters.push((r, val) => val(r, col) >= v); return b; },
      eq(col, v) { s.filters.push((r, val) => val(r, col) === v); return b; },
      in(col, vs) { s.filters.push((r, val) => vs.includes(val(r, col))); return b; },
      insert(p) { s.op = 'insert'; s.payload = [].concat(p); return b; },
      upsert(p) { s.op = 'upsert'; s.payload = [].concat(p); return b; },
      update(p) { s.op = 'update'; s.payload = p; return b; },
      delete() { s.op = 'delete'; return b; },
      then(resolve, reject) { return Promise.resolve().then(() => run(table, s)).then(resolve, reject); },
    };
    return b;
  }

  async function rpc(name, args = {}) {
    const { nb } = args;
    const c = load();
    const uid = session?.user.id;
    const email = (session?.user.email || '').toLowerCase();
    window.__mockLog.push('rpc ' + name);
    if (localStorage.getItem('mock-nosharing')) return { error: { code: 'PGRST202', message: 'Could not find the function' } };
    if (['discover', 'user_stats'].includes(name)) {
      if (localStorage.getItem('mock-nodiscover')) return { data: null, error: { code: 'PGRST202', message: 'Could not find the function' } };
      return rpcDiscover(name, args, c, uid);
    }
    // delete_my_account() of supabase-inventory-and-account.sql
    if (name === 'delete_my_account') {
      if (!uid) return { data: null, error: deny };
      if (localStorage.getItem('mock-noaccountdelete')) {
        return { data: null, error: { code: 'PGRST202', message: 'Could not find the function public.delete_my_account' } };
      }
      c.items = c.items.filter(i => i.user_id !== uid);          // everything of mine
      c.members = c.members.filter(m => m.user_id !== uid);      // my place in other groups
      c.invitations = c.invitations.filter(i => i.email !== email);
      c.reports = c.reports.filter(r => r.author_id !== uid);
      c.reaction_shares = c.reaction_shares.filter(s2 => s2.email !== email);
      c.comments = c.comments.filter(x => x.user_id !== uid);
      c.profiles = c.profiles.filter(p => p.user_id !== uid);
      c.flags = c.flags.filter(f => f.user_id !== uid && f.owner_id !== uid); // (v0.22) on delete cascade
      for (const f of c.feedback) if (f.user_id === uid) f.user_id = null; // kept, but anonymous
      save(c);
      session = null;
      return { data: null, error: null };
    }
    if (name === 'share_notebook') {
      if (!c.items.some(x => x.kind === 'notebook' && x.id === nb && x.user_id === uid && !x.deleted)) {
        return { error: { message: 'Only the owner of a notebook can share it (synchronise it first)' } };
      }
      if (!c.members.some(m => m.notebook_id === nb && m.user_id === uid)) {
        c.members.push({ notebook_id: nb, user_id: uid, email, role: 'owner', created_at: new Date().toISOString() });
      }
    } else if (name === 'accept_invitation') {
      const invitation = c.invitations.find(i => i.notebook_id === nb && i.email === email);
      if (!invitation) return { error: { message: 'Invitation not found' } };
      const member = c.members.find(m => m.notebook_id === nb && m.user_id === uid);
      if (member) { if (member.role !== 'owner') member.role = invitation.role; }
      else c.members.push({ notebook_id: nb, user_id: uid, email: invitation.email, role: invitation.role, created_at: new Date().toISOString() });
      c.invitations = c.invitations.filter(i => i !== invitation);
    }
    save(c);
    return { error: null };
  }

  // discover() and user_stats() of supabase-sharing.sql, section 9
  function rpcDiscover(name, args, c, uid) {
    if (!uid) return { data: null, error: deny };
    const H = helpers(c, uid);
    const counts = (exp, owner) => {
      const rs = c.reports.filter(r => r.experiment_id === exp && r.author_id === owner);
      return { reproduced: rs.filter(r => r.outcome === 'reproduced').length, partial: rs.filter(r => r.outcome === 'partial').length, failed: rs.filter(r => r.outcome === 'failed').length };
    };
    // (v0.22) is_hidden() of the moderation: "hide", or 3 reports without "keep"
    const hidden = (exp, owner) => [exp, ''].some(target => {
      const fs = c.flags.filter(f => f.owner_id === owner && f.experiment_id === target);
      return fs.some(f => f.verdict === 'hide') || (!fs.some(f => f.verdict === 'keep') && fs.filter(f => !f.verdict).length >= 3);
    });
    const publics = c.items.filter(i => i.kind === 'experiment' && H.isPublic(i.id, i.user_id));
    const visibleOnes = publics.filter(i => !hidden(i.id, i.user_id));
    if (name === 'user_stats') {
      const mine = publics.filter(i => i.user_id === args.uid);
      const all = mine.map(i => counts(i.id, i.user_id));
      const sum = k => all.reduce((a, x) => a + x[k], 0);
      return { data: { reactions: mine.length, tested: all.filter(x => x.reproduced + x.partial + x.failed > 0).length, reproduced: sum('reproduced'), partial: sum('partial'), failed: sum('failed') }, error: null };
    }
    const q = (args.search || '').toLowerCase();
    const rows = visibleOnes.filter(i => !args.author || i.user_id === args.author).map(i => {
      const p = c.profiles.find(x => x.user_id === i.user_id);
      const d = clone(i.data);
      delete d.ownerEmail; delete d.sharedBy; delete d.history;
      d.attachments = (d.attachments ?? []).filter(a => a.category !== 'paper');
      return { experiment_id: i.id, owner_id: i.user_id, data: d, author_name: p?.display_name ?? null, institution: p?.institution ?? null, author_domain: p?.email_domain ?? null, ...counts(i.id, i.user_id), updated_at: i.updated_at };
    }).filter(r => !q || [r.data.code, r.data.title, r.data.tags, r.data.procedure, r.author_name, r.institution,
      ...(r.data.components ?? []).flatMap(x => [x.name, x.smiles])].some(v => (v || '').toLowerCase().includes(q)))
      .sort((a, b) => b.updated_at.localeCompare(a.updated_at)).slice(0, Math.min(args.max_rows ?? 60, 200));
    return { data: rows, error: null };
  }

  const fileToDataUrl = (file) => new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(file); });
  const storageAllowed = (path, kind) => {
    const c = load();
    const uid = session?.user.id;
    const H = helpers(c, uid, (session?.user.email || '').toLowerCase());
    const [folder, fileId] = path.split('/');
    if (folder === uid) return true;
    return c.items.some(i => i.kind === 'experiment' && !i.deleted && i.user_id === folder
      && (i.data?.attachments ?? []).some(a => a.id === fileId)
      && (kind === 'read' ? (H.readable(i) || (H.isPublic(i.id, i.user_id) && (i.data?.attachments ?? []).some(a => a.id === fileId && a.category !== 'paper'))) : H.role(H.nbOf(i)) === 'owner'));
  };

  const client = {
    auth: {
      onAuthStateChange(cb) { listeners.push(cb); setTimeout(() => cb('INITIAL_SESSION', session), 0); return { data: {} }; },
      async signInWithPassword({ email, options = {} }) {
        window.__mockLog.push('signIn captcha=' + (options.captchaToken ?? 'none'));
        session = { user: { id: 'u-' + email.split('@')[0], email } };
        localStorage.setItem('mock-session', JSON.stringify(session));
        listeners.forEach(cb => cb('SIGNED_IN', session));
        return { error: null };
      },
      async signUp({ email, options = {} }) {
        window.__mockLog.push('signUp captcha=' + (options.captchaToken ?? 'none'));
        return { data: { session: null, user: { email } }, error: null };
      },
      async signOut() { session = null; localStorage.removeItem('mock-session'); listeners.forEach(cb => cb('SIGNED_OUT', null)); return { error: null }; },
    },
    from,
    rpc,
    storage: {
      from: () => ({
        async upload(path, file) {
          if (!storageAllowed(path, 'write')) return { error: deny };
          const url = await fileToDataUrl(file);
          const c = load(); c.files[path] = url; save(c);
          window.__mockLog.push('upload ' + path);
          return { error: null };
        },
        async download(path) {
          window.__mockLog.push('download ' + path);
          if (!storageAllowed(path, 'read')) return { data: null, error: { message: 'not allowed' } };
          const url = load().files[path];
          // (data: address → file, without fetch: the security policy of the app forbids it)
          if (!url) return { data: null, error: { message: 'not found' } };
          const [head, base64] = url.split(',');
          const bytes = Uint8Array.from(atob(base64), ch => ch.charCodeAt(0));
          return { data: new Blob([bytes], { type: head.slice(5).split(';')[0] }), error: null };
        },
        async list(folder) {
          const c = load();
          const names = Object.keys(c.files)
            .filter(p => p.split('/')[0] === folder && folder === session?.user.id)
            .map(p => ({ name: p.split('/').slice(1).join('/') }));
          return { data: names, error: null };
        },
        async remove(paths) {
          const c = load();
          for (const p of paths) if (p.split('/')[0] === session?.user.id) delete c.files[p];
          save(c);
          return { error: null };
        },
      }),
    },
  };
  window.supabase = { createClient: () => client };
})();
