/**
 * Groups Controller
 * Thin HTTP layer over groupService. groupService already throws
 * HttpError for 403 / 404 / 410 / 400 cases, so handlers just shape
 * the response and forward errors via next(err).
 *
 * Author: Nikola Markovic
 */

const groupService = require('../services/groupService');

const list = async (req, res, next) => {
  try {
    const groups = await groupService.listMyGroups(req.user.id);
    return res.json({ groups });
  } catch (err) {
    return next(err);
  }
};

const create = async (req, res, next) => {
  try {
    const group = await groupService.createGroup(req.user.id, req.body);
    return res.status(201).json({ group });
  } catch (err) {
    return next(err);
  }
};

const get = async (req, res, next) => {
  try {
    const group = await groupService.getGroup(req.params.id, req.user.id);
    return res.json({ group });
  } catch (err) {
    return next(err);
  }
};

const invite = async (req, res, next) => {
  try {
    const result = await groupService.inviteToGroup(
      req.params.id,
      req.user.id,
      req.body.email
    );
    return res.status(201).json(result);
  } catch (err) {
    return next(err);
  }
};

const accept = async (req, res, next) => {
  try {
    const result = await groupService.acceptInvitation(
      req.params.token,
      req.user.id,
      req.user.email
    );
    return res.json(result);
  } catch (err) {
    return next(err);
  }
};

const leave = async (req, res, next) => {
  try {
    await groupService.leaveGroup(req.params.id, req.user.id);
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
};

module.exports = { list, create, get, invite, accept, leave };
