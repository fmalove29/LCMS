// GENERATED from shared demo seed and status JSON. DO NOT EDIT.
// dart format off
class AppCatalogGroup {
  const AppCatalogGroup(this.name,this.items);
  final String name;
  final List<String> items;
}
const appCatalog = <AppCatalogGroup>[
  AppCatalogGroup("Design foundations", ["Overview","Colors","Typography","Spacing","Border radius","Elevation","Iconography","Motion","Breakpoints"]),
  AppCatalogGroup("Components", ["Buttons","Inputs","Select","Selection controls","Cards","Badges","Dialogs","Sheets","Tabs","Navigation","Feedback","Skeleton","Top loader","Data display","Data tables","Charts"]),
  AppCatalogGroup("Business components", ["Customer selector","Product selector","Currency input","Financial summary","Transaction header","Approval timeline","Payment schedule","Payment allocation","Loan card","Customer card","KPI card"]),
  AppCatalogGroup("Application templates", ["Login","Dashboard","Master list","Transaction form","Transaction details","Approval screen","Customer profile","Reports","Mobile dashboard"]),
  AppCatalogGroup("Screen mockups", ["Customer enrollment","Loan application","Loan approval","Payment recording","Collection monitoring","Mobile application"]),
];
