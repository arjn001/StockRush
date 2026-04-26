jest.mock('axios');

const axios = require('axios');
const mailer = require('../src/services/mailer');
const devLogAdapter = require('../src/services/mailer/devLogAdapter');
const resendAdapter = require('../src/services/mailer/resendAdapter');
const verificationEmail = require('../src/services/mailer/templates/verificationEmail');
const groupInviteEmail = require('../src/services/mailer/templates/groupInviteEmail');

describe('mailer dispatcher', () => {
  const ORIGINAL_PROVIDER = process.env.MAILER_PROVIDER;

  afterEach(() => {
    if (ORIGINAL_PROVIDER === undefined) delete process.env.MAILER_PROVIDER;
    else process.env.MAILER_PROVIDER = ORIGINAL_PROVIDER;
    jest.restoreAllMocks();
  });

  test('throws when required fields are missing', async () => {
    await expect(mailer.send({ to: 'a@b.com', subject: 's' })).rejects.toThrow(
      /requires \{ to, subject, html \}/
    );
    await expect(mailer.send({})).rejects.toThrow();
    await expect(mailer.send()).rejects.toThrow();
  });

  test('uses dev-log adapter by default (MAILER_PROVIDER unset)', async () => {
    delete process.env.MAILER_PROVIDER;
    const spy = jest
      .spyOn(devLogAdapter, 'send')
      .mockResolvedValue({ messageId: 'dev-test' });

    const result = await mailer.send({
      to: 'user@example.com',
      subject: 'Hello',
      html: '<p>Hi</p>',
    });

    expect(spy).toHaveBeenCalledTimes(1);
    expect(result).toEqual({ messageId: 'dev-test' });
  });

  test('forwards { to, subject, html, text } to the adapter; defaults text to empty string', async () => {
    process.env.MAILER_PROVIDER = 'devlog';
    const spy = jest
      .spyOn(devLogAdapter, 'send')
      .mockResolvedValue({ messageId: 'dev-2' });

    await mailer.send({
      to: 'user@example.com',
      subject: 'Hello',
      html: '<p>Hi</p>',
    });

    expect(spy).toHaveBeenCalledWith({
      to: 'user@example.com',
      subject: 'Hello',
      html: '<p>Hi</p>',
      text: '',
    });
  });

  test('routes to Resend adapter when MAILER_PROVIDER=resend', async () => {
    process.env.MAILER_PROVIDER = 'resend';
    const spy = jest
      .spyOn(resendAdapter, 'send')
      .mockResolvedValue({ messageId: 'resend-routed' });

    const result = await mailer.send({
      to: 'user@example.com',
      subject: 'Hi',
      html: '<p>Hi</p>',
    });

    expect(spy).toHaveBeenCalledWith({
      to: 'user@example.com',
      subject: 'Hi',
      html: '<p>Hi</p>',
      text: '',
    });
    expect(result).toEqual({ messageId: 'resend-routed' });
  });

  test('throws on unknown provider', async () => {
    process.env.MAILER_PROVIDER = 'bogus';
    await expect(
      mailer.send({ to: 'a@b.com', subject: 's', html: '<p>h</p>' })
    ).rejects.toThrow(/not implemented/);
  });
});

describe('devLogAdapter.send', () => {
  test('returns a dev- prefixed messageId', async () => {
    const result = await devLogAdapter.send({
      to: 'user@example.com',
      subject: 'Subject',
      html: '<p>HTML</p>',
      text: 'text body',
    });
    expect(result.messageId).toMatch(/^dev-[0-9a-f-]+$/);
  });

  test('produces unique messageIds across calls', async () => {
    const a = await devLogAdapter.send({
      to: 't@x', subject: 's', html: '<p>x</p>', text: '',
    });
    const b = await devLogAdapter.send({
      to: 't@x', subject: 's', html: '<p>x</p>', text: '',
    });
    expect(a.messageId).not.toBe(b.messageId);
  });
});

describe('resendAdapter.send', () => {
  const ORIGINAL_KEY = process.env.RESEND_API_KEY;
  const ORIGINAL_FROM = process.env.MAILER_FROM;

  beforeEach(() => {
    process.env.RESEND_API_KEY = 'test-key';
    process.env.MAILER_FROM = 'StockRush <test@example.com>';
    axios.post.mockReset();
  });

  afterEach(() => {
    if (ORIGINAL_KEY === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = ORIGINAL_KEY;
    if (ORIGINAL_FROM === undefined) delete process.env.MAILER_FROM;
    else process.env.MAILER_FROM = ORIGINAL_FROM;
  });

  test('throws MAILER_FAILED when RESEND_API_KEY is not set', async () => {
    delete process.env.RESEND_API_KEY;
    await expect(
      resendAdapter.send({ to: 'a@b.com', subject: 's', html: '<p>h</p>', text: 't' })
    ).rejects.toMatchObject({ statusCode: 500, code: 'MAILER_FAILED' });
    expect(axios.post).not.toHaveBeenCalled();
  });

  test('throws MAILER_FAILED when MAILER_FROM is not set', async () => {
    delete process.env.MAILER_FROM;
    await expect(
      resendAdapter.send({ to: 'a@b.com', subject: 's', html: '<p>h</p>', text: 't' })
    ).rejects.toMatchObject({ statusCode: 500, code: 'MAILER_FAILED' });
    expect(axios.post).not.toHaveBeenCalled();
  });

  test('POSTs the correct body and bearer token to the Resend endpoint', async () => {
    axios.post.mockResolvedValueOnce({ data: { id: 'resend-msg-123' } });

    const result = await resendAdapter.send({
      to: 'user@example.com',
      subject: 'Hello',
      html: '<p>Hi</p>',
      text: 'Hi',
    });

    expect(axios.post).toHaveBeenCalledTimes(1);
    expect(axios.post).toHaveBeenCalledWith(
      'https://api.resend.com/emails',
      {
        from: 'StockRush <test@example.com>',
        to: 'user@example.com',
        subject: 'Hello',
        html: '<p>Hi</p>',
        text: 'Hi',
      },
      {
        headers: {
          Authorization: 'Bearer test-key',
          'Content-Type': 'application/json',
        },
      }
    );
    expect(result).toEqual({ messageId: 'resend-msg-123' });
  });

  test('translates HTTP error response to HttpError(MAILER_FAILED) preserving status', async () => {
    const err = new Error('Bad request');
    err.response = { status: 422, data: { message: 'Invalid recipient' } };
    axios.post.mockRejectedValueOnce(err);

    await expect(
      resendAdapter.send({ to: 'bad', subject: 's', html: '<p>h</p>', text: 't' })
    ).rejects.toMatchObject({ statusCode: 422, code: 'MAILER_FAILED' });
  });

  test('translates network error (no response) to 500 MAILER_FAILED', async () => {
    axios.post.mockRejectedValueOnce(new Error('ECONNRESET'));

    await expect(
      resendAdapter.send({ to: 'a@b.com', subject: 's', html: '<p>h</p>', text: 't' })
    ).rejects.toMatchObject({ statusCode: 500, code: 'MAILER_FAILED' });
  });
});

describe('verificationEmail template', () => {
  test('returns { subject, html, text }', () => {
    const out = verificationEmail(
      { display_name: 'Alice', username: 'alice' },
      'https://app/verify-email?token=abc'
    );
    expect(out).toEqual(
      expect.objectContaining({
        subject: expect.any(String),
        html: expect.any(String),
        text: expect.any(String),
      })
    );
  });

  test('subject mentions verification', () => {
    const { subject } = verificationEmail({ username: 'alice' }, 'https://x/v');
    expect(subject.toLowerCase()).toMatch(/verify/);
  });

  test('html and text both contain the verify URL', () => {
    const url = 'https://app.example.com/verify-email?token=abc123';
    const { html, text } = verificationEmail({ username: 'alice' }, url);
    expect(html).toContain(url);
    expect(text).toContain(url);
  });

  test('uses display_name when present', () => {
    const { html, text } = verificationEmail(
      { display_name: 'Alice Wonder', username: 'alice' },
      'https://x/v'
    );
    expect(html).toContain('Alice Wonder');
    expect(text).toContain('Alice Wonder');
  });

  test('falls back to username when display_name is missing', () => {
    const { html, text } = verificationEmail({ username: 'alice' }, 'https://x/v');
    expect(html).toContain('alice');
    expect(text).toContain('alice');
  });

  test('falls back to "there" when neither name is present', () => {
    const { html, text } = verificationEmail({}, 'https://x/v');
    expect(html).toContain('there');
    expect(text).toContain('there');
  });

  test('escapes HTML in user-provided fields to prevent injection', () => {
    const { html } = verificationEmail(
      { display_name: '<script>alert(1)</script>' },
      'https://x/v'
    );
    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
  });
});

describe('groupInviteEmail template', () => {
  const baseInviter = { display_name: 'Alice', username: 'alice' };
  const baseGroup = { name: 'CS3398 Spring', description: 'Class trading group' };
  const url = 'https://app.example.com/groups/invite/abc123';

  test('returns { subject, html, text }', () => {
    const out = groupInviteEmail(baseInviter, baseGroup, url);
    expect(out).toEqual(
      expect.objectContaining({
        subject: expect.any(String),
        html: expect.any(String),
        text: expect.any(String),
      })
    );
  });

  test('subject includes inviter and group name', () => {
    const { subject } = groupInviteEmail(baseInviter, baseGroup, url);
    expect(subject).toContain('Alice');
    expect(subject).toContain('CS3398 Spring');
  });

  test('html and text both contain the accept URL', () => {
    const { html, text } = groupInviteEmail(baseInviter, baseGroup, url);
    expect(html).toContain(url);
    expect(text).toContain(url);
  });

  test('uses inviter display_name when present', () => {
    const { html } = groupInviteEmail(
      { display_name: 'Alice Wonder', username: 'alice' },
      baseGroup,
      url
    );
    expect(html).toContain('Alice Wonder');
  });

  test('falls back to inviter username when display_name missing', () => {
    const { html } = groupInviteEmail({ username: 'alice' }, baseGroup, url);
    expect(html).toContain('alice');
  });

  test('falls back to "A StockRush user" when no inviter name', () => {
    const { html } = groupInviteEmail({}, baseGroup, url);
    expect(html).toContain('A StockRush user');
  });

  test('includes group description when present', () => {
    const { html, text } = groupInviteEmail(
      baseInviter,
      { name: 'G', description: 'Friendly competition' },
      url
    );
    expect(html).toContain('Friendly competition');
    expect(text).toContain('Friendly competition');
  });

  test('omits description block gracefully when description is missing', () => {
    const { html } = groupInviteEmail(baseInviter, { name: 'G' }, url);
    expect(html).not.toContain('undefined');
    expect(html).not.toContain('null');
  });

  test('escapes HTML in inviter and group fields', () => {
    const { html } = groupInviteEmail(
      { display_name: '<script>x</script>' },
      { name: '<b>Hax</b>', description: 'safe' },
      url
    );
    expect(html).not.toContain('<script>x</script>');
    expect(html).not.toContain('<b>Hax</b>');
    expect(html).toContain('&lt;script&gt;x&lt;/script&gt;');
    expect(html).toContain('&lt;b&gt;Hax&lt;/b&gt;');
  });
});
