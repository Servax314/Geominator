const fs=require('node:fs');
const path=require('node:path');
const {releases}=require('../site/updates.js');
const sections=releases.map(release=>`## ${release.label} — ${release.date}: ${release.title}\n\n${release.changes.map(change=>'- '+change).join('\n')}\n\nDeveloper notes:\n\n${release.developerNotes.map(note=>'- '+note).join('\n')}`);
fs.writeFileSync(path.join(__dirname,'../CHANGELOG.md'),'# Geominator changelog\n\nNewest changes first. This history begins with the workspace publication. The website’s “What’s new” dialog uses the same release entries and tracks read updates separately on each device.\n\n'+sections.join('\n\n')+'\n');
console.log('CHANGELOG.md refreshed from site/updates.js.');
