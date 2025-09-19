import type { RecommendationResponse } from './types';

function download(filename: string, content: string, mime = 'text/plain;charset=utf-8'){
  const blob = new Blob([content], { type: mime });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(link.href);
}

export function exportPlanToJson(plan: RecommendationResponse){
  download('sca-plan.json', JSON.stringify(plan, null, 2), 'application/json');
}

export function exportPlanToMarkdown(plan: RecommendationResponse){
  const weeks = Array.isArray(plan?.learningPlan) ? plan.learningPlan : [];
  let md = `# 8-Week Learning Plan\n\n`;
  weeks.forEach((w: any, i: number) => {
    md += `## Week ${w?.week || i+1}\n\n`;
    const milestones = Array.isArray(w?.milestones) ? w.milestones : (w?.milestones ? [w.milestones] : []);
    const tasks = Array.isArray(w?.tasks) ? w.tasks : (w?.tasks ? [w.tasks] : []);
    md += `### Milestones\n` + (milestones.map((m:string)=>`- ${m}`).join('\n') || '- —') + '\n\n';
    md += `### Tasks\n` + (tasks.map((t:string)=>`- ${t}`).join('\n') || '- —') + '\n\n';
  });
  download('sca-plan.md', md, 'text/markdown;charset=utf-8');
}

export function exportWeekToMarkdown(plan: RecommendationResponse, week: number){
  const weeks = Array.isArray(plan?.learningPlan) ? plan.learningPlan : [];
  const w = weeks.find((x:any)=>Number(x?.week)===Number(week)) || weeks[week-1];
  const milestones = Array.isArray(w?.milestones) ? w.milestones : (w?.milestones ? [w.milestones] : []);
  const tasks = Array.isArray(w?.tasks) ? w.tasks : (w?.tasks ? [w.tasks] : []);
  let md = `## Week ${w?.week || week}\n\n`;
  md += `### Milestones\n` + (milestones.map((m:string)=>`- ${m}`).join('\n') || '- —') + '\n\n';
  md += `### Tasks\n` + (tasks.map((t:string)=>`- ${t}`).join('\n') || '- —') + '\n\n';
  download(`sca-week-${w?.week || week}.md`, md, 'text/markdown;charset=utf-8');
}
