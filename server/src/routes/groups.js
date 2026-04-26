/**
 * Group Routes
 * GET    /api/v1/groups                              — list my groups
 * POST   /api/v1/groups                              — create group
 * GET    /api/v1/groups/:id                          — group detail (members)
 * POST   /api/v1/groups/:id/invitations              — invite by email
 * POST   /api/v1/groups/invitations/:token/accept    — accept invitation
 * POST   /api/v1/groups/:id/leave                    — leave group
 * All routes protected by authMiddleware — JWT required.
 *
 * Author: Nikola Markovic
 */

const express = require('express');
const router = express.Router();
const groupsController = require('../controllers/groupsController');
const authMiddleware = require('../middleware/authMiddleware');
const { validate } = require('../middleware/validate');
const {
  createGroupBody,
  inviteBody,
  groupIdParam,
  acceptParams,
} = require('../validation/groupSchemas');

router.use(authMiddleware);

router.get('/', groupsController.list);

router.post('/', validate({ body: createGroupBody }), groupsController.create);

router.get('/:id', validate({ params: groupIdParam }), groupsController.get);

router.post(
  '/:id/invitations',
  validate({ params: groupIdParam, body: inviteBody }),
  groupsController.invite
);

router.post(
  '/invitations/:token/accept',
  validate({ params: acceptParams }),
  groupsController.accept
);

router.post(
  '/:id/leave',
  validate({ params: groupIdParam }),
  groupsController.leave
);

module.exports = router;
