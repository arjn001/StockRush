const mailer = require('../src/services/mailer');
const devLogAdapter = require('../src/services/mailer/devLogAdapter');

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
