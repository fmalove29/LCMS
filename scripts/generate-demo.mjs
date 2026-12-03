import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve,dirname} from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
const seed=JSON.parse(await readFile(resolve(root,'packages/demo-data/seed.json'),'utf8'));
const statuses=JSON.parse(await readFile(resolve(root,'packages/design-tokens/tokens/status.json'),'utf8'));
const catalog=JSON.parse(await readFile(resolve(root,'packages/design-tokens/catalog.json'),'utf8'));
const examples=JSON.parse(await readFile(resolve(root,'packages/design-tokens/examples.json'),'utf8'));
const warning='GENERATED from shared demo seed and status JSON. DO NOT EDIT.';
const dartStatus=`// ${warning}\n// dart format off\nclass AppStatusSpec {\n  const AppStatusSpec(this.namespace, this.code, this.label, this.tone, this.icon, this.accessibleLabel);\n  final String namespace, code, label, tone, icon, accessibleLabel;\n}\nconst appStatusRegistry = <String, Map<String, AppStatusSpec>> {\n${Object.entries(statuses).map(([ns,entries])=>`  '${ns}': {\n${Object.entries(entries).map(([code,s])=>`    '${code}': AppStatusSpec('${ns}', '${code}', '${s.label}', '${s.tone}', '${s.icon}', '${s.accessibleLabel}'),`).join('\n')}\n  },`).join('\n')}\n};\nAppStatusSpec appStatus(String namespace, String code) {\n  final value=appStatusRegistry[namespace]?[code];\n  if (value == null) throw ArgumentError('Invalid status namespace or code.');\n  return value;\n}\n`;
const outputs={
  'packages/flutter-ui/lib/src/foundations/app_examples.g.dart': `// ${warning}\n// dart format off\nconst appExamples = <String, Map<String, String>>${JSON.stringify(examples,null,2).replaceAll('$','\\$')};\n`,
  'apps/mobile/lib/features/demo/data/demo_seed.g.dart':`// ${warning}\n// dart format off\nconst demoSeedJson = r'''${JSON.stringify(seed)}''';\n`,
  'packages/flutter-ui/lib/src/foundations/app_status.g.dart':dartStatus,
  'packages/flutter-ui/lib/src/foundations/app_catalog.g.dart':`// ${warning}\n// dart format off\nclass AppCatalogGroup {\n  const AppCatalogGroup(this.name,this.items);\n  final String name;\n  final List<String> items;\n}\nconst appCatalog = <AppCatalogGroup>[\n${catalog.map(group=>`  AppCatalogGroup(${JSON.stringify(group.name)}, ${JSON.stringify(group.items)}),`).join('\n')}\n];\n`,
};
for(const [name,content]of Object.entries(outputs)){
  const path=resolve(root,name);
  if(process.argv.includes('--check')){if(await readFile(path,'utf8').catch(()=>'')!==content)throw Error(`Generated demo drift: ${name}`);}
  else{await mkdir(dirname(path),{recursive:true});await writeFile(path,content);}
}
console.log(process.argv.includes('--check')?'Shared demo and status outputs are current.':'Generated Flutter demo and status data.');
