const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema(
    {
        recruiter: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            index: true,
        },

        title: {
            type: String,
            required: true,
            trim: true,
        },

        company: {
            type: String,
            required: true,
            trim: true,
        },

        description: {
            type: String,
            required: true,
            trim: true,
        },

        requiredSkills: {
            type: [String],
            default: [],
        },

        preferredSkills: {
            type: [String],
            default: [],
        },

        location: {
            type: String,
            trim: true,
            default: '',
        },

        employmentType: {
            type: String,
            enum: [
                'full-time',
                'part-time',
                'internship',
                'contract',
            ],
            default: 'full-time',
        },

        experienceLevel: {
            type: String,
            enum: [
                'entry',
                'mid',
                'senior',
            ],
            default: 'entry',
        },

        status: {
            type: String,
            enum: [
                'draft',
                'open',
                'closed',
            ],
            default: 'draft',
        },

        applicationDeadline: {
            type: Date,
        },
    },
    {
        timestamps: true,
    }
);

// Public postings are visible to authenticated users. Unpublished postings belong to their recruiter.
jobSchema.statics.visibleTo = function (user) {
    if (user.role === 'recruiter') {
        return { $or: [{ status: 'open' }, { recruiter: user.userId }] };
    }
    return { status: 'open' };
};

const Job = mongoose.model('Job', jobSchema);

module.exports = Job;