const SKILL_DICTIONARY = {
    javascript: {
        category: 'programming',
        aliases: ['javascript', 'js'],
    },

    python: {
        category: 'programming',
        aliases: ['python'],
    },

    java: {
        category: 'programming',
        aliases: ['java'],
    },

    c: {
        category: 'programming',
        aliases: ['c programming', 'c language'],
    },

    typescript: {
        category: 'programming',
        aliases: ['typescript', 'ts'],
    },

    react: {
        category: 'frontend',
        aliases: ['react', 'react.js', 'reactjs'],
    },

    nextjs: {
        category: 'frontend',
        aliases: ['next.js', 'nextjs', 'next js'],
    },

    tailwindcss: {
        category: 'frontend',
        aliases: ['tailwind css', 'tailwindcss'],
    },

    html: {
        category: 'frontend',
        aliases: ['html', 'html5'],
    },

    css: {
        category: 'frontend',
        aliases: ['css', 'css3'],
    },

    nodejs: {
        category: 'backend',
        aliases: ['node.js', 'nodejs', 'node js', 'node-js'],
    },

    express: {
        category: 'backend',
        aliases: ['express.js', 'expressjs', 'express'],
    },

    fastapi: {
        category: 'backend',
        aliases: ['fastapi', 'fast api'],
    },

    mongodb: {
        category: 'database',
        aliases: ['mongodb', 'mongo db'],
    },

    mysql: {
        category: 'database',
        aliases: ['mysql'],
    },

    docker: { category: 'devops', aliases: ['docker'] },
    aws: { category: 'devops', aliases: ['aws', 'amazon web services'] },
    postgresql: { category: 'database', aliases: ['postgresql', 'postgres'] },

    git: {
        category: 'devops',
        aliases: ['git'],
    },

    github: {
        category: 'devops',
        aliases: ['github'],
    },

    jwt: {
        category: 'security',
        aliases: ['jwt', 'jwt authentication'],
    },

    rbac: {
        category: 'security',
        aliases: ['rbac', 'role based access control'],
    },

    restapi: {
        category: 'backend',
        aliases: [
            'rest api',
            'rest apis',
            'restful api',
            'restful apis',
        ],
    },

    langchain: {
        category: 'ai',
        aliases: ['langchain'],
    },

    rag: {
        category: 'ai',
        aliases: [
            'rag',
            'retrieval augmented generation',
        ],
    },

    gemini: {
        category: 'ai',
        aliases: [
            'gemini api',
            'google gemini',
            'gemini',
        ],
    },

    faiss: {
        category: 'ai',
        aliases: [
            'faiss',
            'faiss vector database',
        ],
    },

    ollama: {
        category: 'ai',
        aliases: ['ollama'],
    },

    cloudinary: {
        category: 'tools',
        aliases: ['cloudinary'],
    },

    vercel: {
        category: 'devops',
        aliases: ['vercel'],
    },

    render: {
        category: 'devops',
        aliases: ['render'],
    },

    postman: {
        category: 'tools',
        aliases: ['postman'],
    },
};
const normalizeText = (text) => {
    return text
        .toLowerCase()
        .replace(/[^\w\s.+#-]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
};

const skillKey = (name) => name.toLowerCase().trim().replace(/[.\s_-]+/g, '');
const aliases = new Map();
for (const [skill, definition] of Object.entries(SKILL_DICTIONARY)) {
    for (const alias of [skill, ...definition.aliases]) {
        aliases.set(skillKey(alias), skill);
    }
}

function canonicalSkill(value) {
    if (typeof value !== 'string') return '';
    const name = value.toLowerCase().trim().replace(/\s+/g, ' ');
    return aliases.get(skillKey(name)) || name;
}

function mentionsSkill(normalizedText, term) {
    const normalized = normalizeText(term);
    if (!normalized) return false;
    const escaped = normalized.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const leftBoundary = normalized === 'js' || normalized === 'ts' ? '[^a-z0-9.+#]' : '[^a-z0-9+#]';
    return new RegExp(`(^|${leftBoundary})${escaped}(?=$|[^a-z0-9+#])`, 'i').test(normalizedText);
}

const extractSkills = (text) => {
    if (typeof text !== 'string' || !text) return [];
    const normalizedText = normalizeText(text);
    const foundSkills = [];
    for (const [name, definition] of Object.entries(SKILL_DICTIONARY)) {
        if (definition.aliases.some(alias => mentionsSkill(normalizedText, alias))) {
            foundSkills.push({ name, category: definition.category });
        }
    }
    return foundSkills;
};

module.exports = {
    extractSkills,
    canonicalSkill,
    normalizeText,
    mentionsSkill,
};