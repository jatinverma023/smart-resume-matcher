const { canonicalSkill, extractSkills, mentionsSkill, normalizeText } = require('./skillExtractor');

function uniqueSkills(values = []) {
    return [...new Set(values.map(canonicalSkill).filter(Boolean))];
}

function analyzeGroup(skills, matches) {
    const matchedSkills = skills.filter(matches);
    return {
        total: skills.length,
        matched: matchedSkills.length,
        coverage: skills.length ? Math.round(10000 * matchedSkills.length / skills.length) / 100 : null,
        matchedSkills,
        missingSkills: skills.filter(skill => !matchedSkills.includes(skill)),
    };
}

function calculateMatch(resume, job) {
    const text = resume.parsedText || '';
    // Re-extract old documents with today's vocabulary without modifying the saved resume.
    const known = new Set([...(resume.skills || []), ...extractSkills(text)]
        .map(skill => canonicalSkill(typeof skill === 'string' ? skill : skill.name)));
    const normalizedText = normalizeText(text);
    const matches = skill => known.has(skill) || mentionsSkill(normalizedText, skill);
    const requiredSkills = uniqueSkills(job.requiredSkills);
    const requiredSet = new Set(requiredSkills);
    const preferredSkills = uniqueSkills(job.preferredSkills).filter(skill => !requiredSet.has(skill));
    const required = analyzeGroup(requiredSkills, matches);
    const preferred = analyzeGroup(preferredSkills, matches);

    const totalWeight = (required.total ? 70 : 0) + (preferred.total ? 30 : 0);
    const earned = (required.total ? 70 * required.matched / required.total : 0)
        + (preferred.total ? 30 * preferred.matched / preferred.total : 0);
    return {
        score: totalWeight ? Math.round(10000 * earned / totalWeight) / 100 : null,
        scoringVersion: 2,
        required,
        preferred,
    };
}

module.exports = { calculateMatch };
