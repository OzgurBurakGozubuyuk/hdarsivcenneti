const mongoose = require('mongoose');

const discussionCommentSchema = new mongoose.Schema(
  {
    topicId: {
      type: String,
      default: 'weekly_q_1',
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    content: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
  },
  {
    timestamps: true,
  }
);

discussionCommentSchema.index({ topicId: 1, createdAt: -1 });

module.exports = mongoose.model('DiscussionComment', discussionCommentSchema);
