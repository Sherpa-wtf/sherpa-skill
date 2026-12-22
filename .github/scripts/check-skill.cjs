/**
 * Falla si el MCP de Sherpa no podría publicar la skill. El MCP la lee de `main` y, si el encabezado
 * de SKILL.md no se puede leer, sirve una copia vieja sin avisar.
 *
 * Mismas reglas que `parseSkillFrontmatter` y `buildSkillSnapshot` de Genesis-Backend
 * (src/mcp/skillSnapshot.ts): si cambian allá, cambian acá.
 *
 * Uso: node .github/scripts/check-skill.cjs [carpeta de la skill]
 */
const { readFileSync } = require("fs");
const path = require("path");
const yaml = require("js-yaml");

const SKILL_NAME = "sherpa-bot-optimizer";
const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/;

const findProblem = (markdown) => {
  const match = FRONTMATTER.exec(markdown.replace(/^\uFEFF/, ""));
  if (!match) return "no empieza con un encabezado entre líneas ---";
  let header;
  try {
    header = yaml.load(match[1], { schema: yaml.JSON_SCHEMA });
  } catch (error) {
    return `el encabezado no es YAML válido (suele ser un ": " dentro de la descripción): ${error.message}`;
  }
  if (typeof header !== "object" || header === null || Array.isArray(header)) {
    return "el encabezado tiene que ser un objeto";
  }
  if (header.name !== SKILL_NAME) return `el encabezado tiene que declarar name: ${SKILL_NAME}`;
  if (typeof header.description !== "string" || header.description.trim() === "") {
    return "el encabezado no trae description";
  }
  return undefined;
};

const skillDir = process.argv[2] || path.join("skills", SKILL_NAME);
const skillFile = path.join(skillDir, "SKILL.md");
const problem = findProblem(readFileSync(skillFile, "utf8"));
if (problem) {
  console.error(`${skillFile}: ${problem}\nAsí el MCP no publica la skill y sigue sirviendo una versión vieja.`);
  process.exit(1);
}
console.log(`${skillFile}: el encabezado está bien.`);
