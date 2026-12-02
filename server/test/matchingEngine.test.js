const { test } = require('node:test');
const assert = require('node:assert/strict');
const { calculateMatch } = require('../services/matchingEngine');

const scenarios = [
    ['no criteria', '', [], [], null],
    ['no required skills matched', '', ['React'], [], 0],
    ['aliases on both sides', 'React.js', ['React JS'], [], 100],
    ['previously missing vocabulary', 'Docker AWS PostgreSQL', ['Docker', 'Amazon Web Services', 'Postgres'], [], 100],
    ['preferred only', 'TypeScript', [], ['TS', 'React'], 50],
    ['duplicate aliases', 'React', ['React', 'React.js', 'Python'], [], 50],
    ['required takes precedence', 'React', ['React'], ['ReactJS', 'Docker'], 70],
    ['both groups populated', 'React Docker', ['React', 'Python'], ['Docker'], 65],
    ['custom full term', 'Apache Kafka', ['Kafka'], [], 100],
    ['library suffix alone does not establish a language', 'React.js', ['JavaScript'], [], 0],
    ['distinct language names', 'C++', ['C', 'C#'], [], 0],
];
for (const [label, parsedText, requiredSkills, preferredSkills, expected] of scenarios) {
    test(label, () => {
        const match = calculateMatch({ parsedText, skills: [] }, { requiredSkills, preferredSkills });
        assert.equal(match.score, expected);
        assert.equal(match.scoringVersion, 2);
        if (!preferredSkills.length) assert.equal(match.preferred.coverage, null);
    });
}

test('matches saved skills even when legacy text is unavailable', () => {
    const resume = { skills: [{ name: 'react' }, { name: 'nodejs' }] };
    assert.equal(calculateMatch(resume, { requiredSkills: ['React.js', 'Node.js'] }).score, 100);
});
