/**
 * Client AI Tools service.
 * All three tools are POST requests that run server-side rule-based generation.
 * The backend is designed so a real LLM can replace the logic later without
 * changing this service layer.
 */
import { post } from './api'

/**
 * Generate a project description.
 * @param {{ title, category, skills?, budget_min?, budget_max?, requirements? }} data
 */
export async function generateProjectDescription(data) {
  return post('/client/ai/describe-project', data)
}

/**
 * Estimate a PKR budget range for a project.
 * @param {{ title, category, skills?, complexity?, scope? }} data
 */
export async function estimateProjectBudget(data) {
  return post('/client/ai/estimate-budget', data)
}

/**
 * Recommend skills for a project.
 * @param {{ title, description?, category? }} data
 */
export async function recommendProjectSkills(data) {
  return post('/client/ai/recommend-skills', data)
}
