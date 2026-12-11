/**
 * Real SMTP protocol test: createMailer() talks to an in-process SMTP server over a TCP socket.
 * No MongoDB or internet needed. It proves delivery, auth failure and unreachable-server errors.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SMTPServer } from 'smtp-server';
import { simpleParser, type ParsedMail } from 'mailparser';
import { createMailer } from '../src/services/notifications.js';

const mail = { from: 'Events <no-reply@example.com>', to: 'user@example.com', subject: 'Registration confirmed: Demo', text: 'Registration ID: ABC123' };

test('createMailer delivers over real SMTP and surfaces auth and connection errors', async () => {
  const received: ParsedMail[] = [];
  const server = new SMTPServer({
    allowInsecureAuth: true, disabledCommands: ['STARTTLS'],
    onAuth: (a, _s, cb) => (a.username === 'u' && a.password === 'p' ? cb(null, { user: 1 }) : cb(new Error('bad creds'))),
    onData: (stream, _s, cb) => { simpleParser(stream).then((m) => { received.push(m); cb(); }, cb); },
  });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.server.address() as { port: number };
  try {
    await createMailer(`smtp://u:p@127.0.0.1:${port}/?ignoreTLS=true`)(mail);
    assert.equal(received.length, 1);
    assert.equal(received[0]!.subject, mail.subject);
    assert.match(received[0]!.text ?? '', /ABC123/);
    await assert.rejects(createMailer(`smtp://u:WRONG@127.0.0.1:${port}/?ignoreTLS=true`)(mail), /535|Invalid login/);
  } finally { await new Promise<void>((r) => server.close(() => r())); }
  await assert.rejects(createMailer(`smtp://u:p@127.0.0.1:${port}/?ignoreTLS=true`)(mail));
});
