import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { getQueueToken } from '@nestjs/bull';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { configureApp } from './../src/app.setup';

process.env.NODE_ENV = 'development';
process.env.THROTTLE_LIMIT = '10000';

let counter = Date.now() % 100000000;
const newPhone = () =>
  `5511${String(90000000 + (counter++ % 9999999)).padStart(9, '9')}`;

describe('Football confirmation app (e2e)', () => {
  let app: INestApplication<App>;
  const http = () => request(app.getHttpServer());

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.get(getQueueToken('notifications')).close();
    await app.get(getQueueToken('scheduler')).close();
    await app.close();
  });

  async function loginWithOtp(name: string) {
    const phone = newPhone();
    const { body } = await http()
      .post('/api/v1/auth/otp/request')
      .send({ phone })
      .expect(202);
    const res = await http()
      .post('/api/v1/auth/otp/verify')
      .send({ phone, code: body.devCode, name })
      .expect(200);
    return {
      token: res.body.accessToken as string,
      user: res.body.user,
      phone,
    };
  }
  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });
  const inFuture = (hours: number) =>
    new Date(Date.now() + hours * 3600_000).toISOString();

  it('GET /api/health responds 200', async () => {
    const { body } = await http().get('/api/health').expect(200);
    expect(body).toEqual({ status: 'ok', db: 'up', redis: 'up' });
  });

  it('rejects unauthenticated access', async () => {
    await http().get('/api/v1/groups').expect(401);
  });

  it('runs the main flow and enforces per-group authorization', async () => {
    const admin = await loginWithOtp('Admin');
    const group = (
      await http()
        .post('/api/v1/groups')
        .set(auth(admin.token))
        .send({ name: 'Racha E2E' })
        .expect(201)
    ).body;
    const gid = group.id;
    const invite = (
      await http()
        .post(`/api/v1/groups/${gid}/invite-code`)
        .set(auth(admin.token))
        .expect(201)
    ).body;

    // create match
    const scheduledAt = inFuture(24);
    const match = (
      await http()
        .post(`/api/v1/groups/${gid}/matches`)
        .set(auth(admin.token))
        .send({ scheduledAt })
        .expect(201)
    ).body;
    await http()
      .post(`/api/v1/groups/${gid}/matches`)
      .set(auth(admin.token))
      .send({ scheduledAt })
      .expect(409);
    expect(
      new Date(match.scheduledAt).getTime() -
        new Date(match.responseDeadlineAt).getTime(),
    ).toBe(2 * 3600_000);

    // preview + quick-join (new phone) and conflict on existing phone
    await http()
      .get(`/api/v1/invites/${invite.code}`)
      .expect(200)
      .expect(({ body }) => expect(body.groupName).toBe('Racha E2E'));
    const quickPhone = newPhone();
    const quick = (
      await http()
        .post(`/api/v1/invites/${invite.code}/quick-join`)
        .send({ name: 'Jogador Rápido', phone: quickPhone })
        .expect(201)
    ).body;
    expect(quick.scope).toBe('group');
    // existing phones get the SAME shape (no enumeration) but a token that is useless
    for (const phone of [quickPhone, admin.phone]) {
      const decoy = (
        await http()
          .post(`/api/v1/invites/${invite.code}/quick-join`)
          .send({ name: 'Impostor', phone })
          .expect(201)
      ).body;
      expect(decoy.scope).toBe('group');
      expect(decoy.groupId).toBe(gid);
      await http()
        .get('/api/v1/auth/me')
        .set(auth(decoy.accessToken))
        .expect(401);
    }

    // admin registers a player by phone -> personal link -> group session
    const link = (
      await http()
        .post(`/api/v1/groups/${gid}/members`)
        .set(auth(admin.token))
        .send({ name: 'Carlos', phone: newPhone() })
        .expect(201)
    ).body;
    const carlos = (
      await http()
        .post('/api/v1/auth/link')
        .send({ token: link.token })
        .expect(200)
    ).body;
    expect(carlos.scope).toBe('group');
    expect(carlos.groupId).toBe(gid);

    // player votes: going + 2 guests => +3 present
    const vote = await http()
      .put(`/api/v1/groups/${gid}/matches/${match.id}/attendance/me`)
      .set(auth(carlos.accessToken))
      .send({ status: 'going', guestsCount: 2 })
      .expect(200);
    expect(vote.body.totals).toMatchObject({
      confirmed: 1,
      guests: 2,
      totalPresent: 3,
    });

    // goalkeeper slot: claimed, occupied for others
    await http()
      .put(`/api/v1/groups/${gid}/matches/${match.id}/goalkeepers/1`)
      .set(auth(carlos.accessToken))
      .expect(200);
    const conflict = await http()
      .put(`/api/v1/groups/${gid}/matches/${match.id}/goalkeepers/1`)
      .set(auth(quick.accessToken))
      .expect(409);
    expect(conflict.body.message).toContain('Carlos');

    // players are denied admin actions in the backend (403)
    await http()
      .patch(`/api/v1/groups/${gid}/matches/${match.id}`)
      .set(auth(carlos.accessToken))
      .send({ location: 'x' })
      .expect(403);
    await http()
      .post(`/api/v1/groups/${gid}/members`)
      .set(auth(carlos.accessToken))
      .send({ name: 'X', phone: newPhone() })
      .expect(403);
    await http()
      .put(
        `/api/v1/groups/${gid}/matches/${match.id}/attendances/${quick.user.id}`,
      )
      .set(auth(carlos.accessToken))
      .send({ status: 'going', guestsCount: 0 })
      .expect(403);
    await http()
      .get(`/api/v1/groups/${gid}/matches/${match.id}/attendances`)
      .set(auth(carlos.accessToken))
      .expect(403);

    // admin sets someone else's answer
    const set = await http()
      .put(
        `/api/v1/groups/${gid}/matches/${match.id}/attendances/${quick.user.id}`,
      )
      .set(auth(admin.token))
      .send({ status: 'going', guestsCount: 1 })
      .expect(200);
    expect(set.body.totals.totalPresent).toBe(5);

    // time change generates in-app notifications (everyone but the author)
    const newTime = inFuture(30);
    await http()
      .patch(`/api/v1/groups/${gid}/matches/${match.id}`)
      .set(auth(admin.token))
      .send({ scheduledAt: newTime })
      .expect(200);
    let items: Array<{ type: string }> = [];
    for (let i = 0; i < 20 && !items.length; i++) {
      await new Promise((r) => setTimeout(r, 250));
      items = (
        await http()
          .get('/api/v1/notifications')
          .set(auth(carlos.accessToken))
          .expect(200)
      ).body.items;
    }
    expect(items[0].type).toBe('match_time_changed');
    const own = await http()
      .get('/api/v1/notifications')
      .set(auth(admin.token))
      .expect(200);
    expect(own.body.items).toHaveLength(0);

    // isolation: other group's admin gets 404; group token on other group 404; group token cannot create group
    const other = await loginWithOtp('Outro Admin');
    await http()
      .get(`/api/v1/groups/${gid}/matches/current`)
      .set(auth(other.token))
      .expect(404);
    await http()
      .patch(`/api/v1/groups/${gid}/matches/${match.id}`)
      .set(auth(other.token))
      .send({ location: 'x' })
      .expect(404);
    const otherGroup = (
      await http()
        .post('/api/v1/groups')
        .set(auth(other.token))
        .send({ name: 'Outro' })
        .expect(201)
    ).body;
    await http()
      .get(`/api/v1/groups/${otherGroup.id}/matches/current`)
      .set(auth(carlos.accessToken))
      .expect(404);
    await http()
      .get(`/api/v1/groups/${otherGroup.id}/matches/${match.id}`)
      .set(auth(other.token))
      .expect(404);
    await http()
      .post('/api/v1/groups')
      .set(auth(carlos.accessToken))
      .send({ name: 'Nope' })
      .expect(403);

    // revoking the personal link kills the group session
    await http()
      .post(`/api/v1/groups/${gid}/members/${link.member.id}/personal-link`)
      .set(auth(admin.token))
      .expect(201);
    await http()
      .get(`/api/v1/groups/${gid}/matches/current`)
      .set(auth(carlos.accessToken))
      .expect(401);
    await http()
      .post('/api/v1/auth/link')
      .send({ token: link.token })
      .expect(401);

    // last admin cannot leave
    await http()
      .delete(`/api/v1/groups/${gid}/members/me`)
      .set(auth(admin.token))
      .expect(422);
  });

  it('blocks the personal-link takeover of an existing account (critical fix)', async () => {
    const victim = await loginWithOtp('Vitima Real');
    const attacker = await loginWithOtp('Atacante');
    const group = (
      await http()
        .post('/api/v1/groups')
        .set(auth(attacker.token))
        .send({ name: 'Grupo do atacante' })
        .expect(201)
    ).body;

    // adding an existing phone: no credential, and the real name is never echoed
    const added = (
      await http()
        .post(`/api/v1/groups/${group.id}/members`)
        .set(auth(attacker.token))
        .send({ name: 'Qualquer', phone: victim.phone })
        .expect(201)
    ).body;
    expect(added.token).toBeNull();
    expect(added.url).toBeNull();
    expect(added.member.name).toBe('Qualquer');
    expect(JSON.stringify(added)).not.toContain('Vitima Real');

    // forcing a personal link for that account is refused
    await http()
      .post(
        `/api/v1/groups/${group.id}/members/${added.member.id}/personal-link`,
      )
      .set(auth(attacker.token))
      .expect(409);

    // a link session can never edit the global profile
    const fresh = (
      await http()
        .post(`/api/v1/groups/${group.id}/members`)
        .set(auth(attacker.token))
        .send({ name: 'Novo', phone: newPhone() })
        .expect(201)
    ).body;
    const linkSession = (
      await http()
        .post('/api/v1/auth/link')
        .send({ token: fresh.token })
        .expect(200)
    ).body;
    await http()
      .patch('/api/v1/users/me')
      .set(auth(linkSession.accessToken))
      .send({ name: 'Hackeado' })
      .expect(403);

    // the victim keeps the original name
    const me = await http()
      .get('/api/v1/auth/me')
      .set(auth(victim.token))
      .expect(200);
    expect(me.body.name).toBe('Vitima Real');
  });

  it('renews and revokes sessions', async () => {
    const user = await loginWithOtp('Sessao');
    const renewed = (
      await http()
        .post('/api/v1/auth/refresh')
        .set(auth(user.token))
        .expect(200)
    ).body;
    await http()
      .get('/api/v1/auth/me')
      .set(auth(renewed.accessToken))
      .expect(200);
    await http()
      .post('/api/v1/auth/logout')
      .set(auth(renewed.accessToken))
      .expect(204);
    await http().get('/api/v1/auth/me').set(auth(user.token)).expect(401);
    await http()
      .get('/api/v1/auth/me')
      .set(auth(renewed.accessToken))
      .expect(401);
  });
});
