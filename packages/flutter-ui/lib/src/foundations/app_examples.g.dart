// GENERATED from shared demo seed and status JSON. DO NOT EDIT.
// dart format off
const appExamples = <String, Map<String, String>>{
  "inputs": {
    "react": "<AppInput label=\"Customer name\" required description=\"Fictional details only.\" />",
    "flutter": "AppInput(label: 'Customer name', required: true, helper: 'Fictional details only.')"
  },
  "currency-input": {
    "react": "<AppCurrencyInput label=\"Payment amount\" valueMinor={amount} onValueChange={setAmount} minMinor={1} />",
    "flutter": "AppCurrencyInput(label: 'Payment amount', valueMinor: amount, minMinor: 1, onValueChanged: (value) => setState(() => amount = value))"
  },
  "badges": {
    "react": "<AppStatusBadge namespace=\"approval\" code=\"ForReview\" variant=\"soft\" />",
    "flutter": "AppStatusBadge(status: appStatus('approval', 'ForReview'), variant: AppBadgeVariant.soft)"
  },
  "cards": {
    "react": "<AppCard title=\"Customer information\" description=\"Demonstration account\">{content}</AppCard>",
    "flutter": "AppCard(title: 'Customer information', description: 'Demonstration account', child: content)"
  },
  "customer-card": {
    "react": "<AppCard title=\"Customer information\" description=\"Demonstration account\">{content}</AppCard>",
    "flutter": "AppCard(title: 'Customer information', description: 'Demonstration account', child: content)"
  },
  "financial-summary": {
    "react": "<AppFinancialSummary rows={[{label: \"Principal\", value: 1250000}, {label: \"Total payable\", value: 1287500, emphasis: true}]} />",
    "flutter": "AppFinancialSummary(rows: [(label: 'Principal', value: 1250000), (label: 'Total payable', value: 1287500)])"
  },
  "payment-allocation": {
    "react": "<AppFinancialSummary rows={[{label: \"Principal\", value: 1250000}, {label: \"Total payable\", value: 1287500, emphasis: true}]} />",
    "flutter": "AppFinancialSummary(rows: [(label: 'Principal', value: 1250000), (label: 'Total payable', value: 1287500)])"
  },
  "data-display": {
    "react": "<AppFinancialAmount value={1287500} large masked={privacyEnabled} />",
    "flutter": "AppFinancialAmount(value: 1287500, large: true, masked: privacyEnabled)"
  },
  "kpi-card": {
    "react": "<AppFinancialAmount value={1287500} large masked={privacyEnabled} />",
    "flutter": "AppFinancialAmount(value: 1287500, large: true, masked: privacyEnabled)"
  },
  "customer-selector": {
    "react": "<AppCombobox label=\"Customer\" options={customerOptions} value={customerId} onChange={setCustomerId} />",
    "flutter": "AppCombobox(label: 'Customer', options: customerNames, value: selectedCustomer, onSelected: (value) => setState(() => selectedCustomer = value))"
  },
  "product-selector": {
    "react": "<AppCombobox label=\"Customer\" options={customerOptions} value={customerId} onChange={setCustomerId} />",
    "flutter": "AppCombobox(label: 'Customer', options: customerNames, value: selectedCustomer, onSelected: (value) => setState(() => selectedCustomer = value))"
  },
  "charts": {
    "react": "<AppChart title=\"Collections vs expected\" data={series} kind=\"area\" />",
    "flutter": "AppChart(title: 'Collections vs expected', data: series, kind: AppChartKind.area)"
  },
  "approval-timeline": {
    "react": "<AppApprovalTimeline events={history} />",
    "flutter": "AppApprovalTimeline(events: history)"
  },
  "data-tables": {
    "react": "<AppDataTable data={rows} columns={columns} searchLabel=\"Search installments\" />",
    "flutter": "AppPaymentSchedule(entries: entries, masked: privacyEnabled)"
  },
  "payment-schedule": {
    "react": "<AppDataTable data={rows} columns={columns} searchLabel=\"Search installments\" />",
    "flutter": "AppPaymentSchedule(entries: entries, masked: privacyEnabled)"
  },
  "loan-card": {
    "react": "<AppLoanCard reference=\"LA-2026-000001\" title=\"Cash loan\" totalPayable={1287500} remaining={1030000} status={<AppStatusBadge namespace=\"loan\" code=\"Active\" />} />",
    "flutter": "AppLoanCard(reference: 'LA-2026-000001', title: 'Cash loan', totalPayable: 1287500, remaining: 1030000, status: appStatus('loan', 'Active'), onTap: openLoan)"
  },
  "selection-controls": {
    "react": "<AppSwitch checked={privacyEnabled} onCheckedChange={setPrivacyEnabled} aria-label=\"Hide balances\" />",
    "flutter": "SwitchListTile(title: const Text('Hide balances'), value: privacyEnabled, onChanged: (value) => setState(() => privacyEnabled = value))"
  },
  "dialogs": {
    "react": "<AppDialog open={open} onOpenChange={setOpen} title=\"Submit demo application?\">{confirmation}</AppDialog>",
    "flutter": "showAppConfirmation(context, title: 'Submit demo application?', description: 'This changes demonstration state only.', confirmLabel: 'Submit demo')"
  },
  "sheets": {
    "react": "<AppSheet open={open} onOpenChange={setOpen}><AppSheetContent><AppSheetHeader><AppSheetTitle>Filters</AppSheetTitle></AppSheetHeader>{filters}</AppSheetContent></AppSheet>",
    "flutter": "showModalBottomSheet<void>(context: context, useSafeArea: true, builder: (context) => filterContent)"
  },
  "tabs": {
    "react": "<AppTabs defaultValue=\"summary\"><AppTabsList><AppTabsTrigger value=\"summary\">Summary</AppTabsTrigger></AppTabsList><AppTabsContent value=\"summary\">{summary}</AppTabsContent></AppTabs>",
    "flutter": "DefaultTabController(length: 2, child: Column(children: [const TabBar(tabs: [Tab(text: 'Summary'), Tab(text: 'Schedule')]), Expanded(child: TabBarView(children: [summary, schedule]))]))"
  },
  "navigation": {
    "react": "<AppButton asChild variant=\"outline\"><Link href=\"/dashboard\">Business overview</Link></AppButton>",
    "flutter": "AppButton(label: 'My loans', onPressed: () => context.go('/loans'))"
  },
  "feedback": {
    "react": "<AppStatePanel kind=\"error\" title=\"Unable to load records\" description=\"Try loading the demonstration again.\" onRetry={retry} />",
    "flutter": "AppStatePanel(title: 'Unable to load records', description: 'Try loading the demonstration again.', action: AppButton(label: 'Retry', onPressed: retry))"
  },
  "transaction-header": {
    "react": "<AppPageHeader title=\"Loan application\" description=\"Demonstration data\" actions={actions} />",
    "flutter": "AppBar(title: const Text('Loan application'), actions: actions)"
  },
  "colors": {
    "react": "// Import generated semantic styles once in the application layout.\nimport \"@lendflow/react-ui/styles.css\";\n// Use the shared components and semantic Tailwind classes.",
    "flutter": "MaterialApp(theme: AppTheme.light, darkTheme: AppTheme.dark, themeMode: ThemeMode.system, home: const DemoStudioPage())"
  },
  "typography": {
    "react": "// Import generated semantic styles once in the application layout.\nimport \"@lendflow/react-ui/styles.css\";\n// Use the shared components and semantic Tailwind classes.",
    "flutter": "MaterialApp(theme: AppTheme.light, darkTheme: AppTheme.dark, themeMode: ThemeMode.system, home: const DemoStudioPage())"
  },
  "spacing": {
    "react": "// Import generated semantic styles once in the application layout.\nimport \"@lendflow/react-ui/styles.css\";\n// Use the shared components and semantic Tailwind classes.",
    "flutter": "MaterialApp(theme: AppTheme.light, darkTheme: AppTheme.dark, themeMode: ThemeMode.system, home: const DemoStudioPage())"
  },
  "border-radius": {
    "react": "// Import generated semantic styles once in the application layout.\nimport \"@lendflow/react-ui/styles.css\";\n// Use the shared components and semantic Tailwind classes.",
    "flutter": "MaterialApp(theme: AppTheme.light, darkTheme: AppTheme.dark, themeMode: ThemeMode.system, home: const DemoStudioPage())"
  },
  "elevation": {
    "react": "// Import generated semantic styles once in the application layout.\nimport \"@lendflow/react-ui/styles.css\";\n// Use the shared components and semantic Tailwind classes.",
    "flutter": "MaterialApp(theme: AppTheme.light, darkTheme: AppTheme.dark, themeMode: ThemeMode.system, home: const DemoStudioPage())"
  },
  "iconography": {
    "react": "// Import generated semantic styles once in the application layout.\nimport \"@lendflow/react-ui/styles.css\";\n// Use the shared components and semantic Tailwind classes.",
    "flutter": "MaterialApp(theme: AppTheme.light, darkTheme: AppTheme.dark, themeMode: ThemeMode.system, home: const DemoStudioPage())"
  },
  "motion": {
    "react": "// Import generated semantic styles once in the application layout.\nimport \"@lendflow/react-ui/styles.css\";\n// Use the shared components and semantic Tailwind classes.",
    "flutter": "MaterialApp(theme: AppTheme.light, darkTheme: AppTheme.dark, themeMode: ThemeMode.system, home: const DemoStudioPage())"
  },
  "breakpoints": {
    "react": "// Import generated semantic styles once in the application layout.\nimport \"@lendflow/react-ui/styles.css\";\n// Use the shared components and semantic Tailwind classes.",
    "flutter": "MaterialApp(theme: AppTheme.light, darkTheme: AppTheme.dark, themeMode: ThemeMode.system, home: const DemoStudioPage())"
  },
  "overview": {
    "react": "// Import generated semantic styles once in the application layout.\nimport \"@lendflow/react-ui/styles.css\";\n// Use the shared components and semantic Tailwind classes.",
    "flutter": "MaterialApp(theme: AppTheme.light, darkTheme: AppTheme.dark, themeMode: ThemeMode.system, home: const DemoStudioPage())"
  },
  "login": {
    "react": "<AppButton asChild><Link href=\"/login\">Open demonstration screen</Link></AppButton>",
    "flutter": "AppButton(label: 'Open customer screen', onPressed: () => context.go('/login'))"
  },
  "dashboard": {
    "react": "<AppButton asChild><Link href=\"/dashboard\">Open demonstration screen</Link></AppButton>",
    "flutter": "AppButton(label: 'Open customer screen', onPressed: () => context.go('/home'))"
  },
  "master-list": {
    "react": "<AppButton asChild><Link href=\"/customers\">Open demonstration screen</Link></AppButton>",
    "flutter": "AppButton(label: 'Open customer screen', onPressed: () => context.go('/loans'))"
  },
  "transaction-form": {
    "react": "<AppButton asChild><Link href=\"/loans/application\">Open demonstration screen</Link></AppButton>",
    "flutter": "AppButton(label: 'Open customer screen', onPressed: () => context.go('/loans'))"
  },
  "transaction-details": {
    "react": "<AppButton asChild><Link href=\"/loans/application?id=LA-2026-000001\">Open demonstration screen</Link></AppButton>",
    "flutter": "AppButton(label: 'Open customer screen', onPressed: () => context.go('/loans/LA-2026-000001'))"
  },
  "approval-screen": {
    "react": "<AppButton asChild><Link href=\"/loans/review\">Open demonstration screen</Link></AppButton>",
    "flutter": "AppButton(label: 'Open customer screen', onPressed: () => context.go('/loans'))"
  },
  "customer-profile": {
    "react": "<AppButton asChild><Link href=\"/customers/profile?id=CUS-0001\">Open demonstration screen</Link></AppButton>",
    "flutter": "AppButton(label: 'Open customer screen', onPressed: () => context.go('/profile'))"
  },
  "reports": {
    "react": "<AppButton asChild><Link href=\"/reports/collections\">Open demonstration screen</Link></AppButton>",
    "flutter": "AppButton(label: 'Open customer screen', onPressed: () => context.go('/statement'))"
  },
  "mobile-dashboard": {
    "react": "<AppButton asChild><Link href=\"/login\">Open demonstration screen</Link></AppButton>",
    "flutter": "AppButton(label: 'Open customer screen', onPressed: () => context.go('/home'))"
  },
  "customer-enrollment": {
    "react": "<AppButton asChild><Link href=\"/customers/enrollment\">Open demonstration screen</Link></AppButton>",
    "flutter": "AppButton(label: 'Open customer screen', onPressed: () => context.go('/profile'))"
  },
  "loan-application": {
    "react": "<AppButton asChild><Link href=\"/loans/application\">Open demonstration screen</Link></AppButton>",
    "flutter": "AppButton(label: 'Open customer screen', onPressed: () => context.go('/loans'))"
  },
  "loan-approval": {
    "react": "<AppButton asChild><Link href=\"/loans/review\">Open demonstration screen</Link></AppButton>",
    "flutter": "AppButton(label: 'Open customer screen', onPressed: () => context.go('/loans'))"
  },
  "payment-recording": {
    "react": "<AppButton asChild><Link href=\"/payments/record\">Open demonstration screen</Link></AppButton>",
    "flutter": "AppButton(label: 'Open customer screen', onPressed: () => context.go('/payments'))"
  },
  "collection-monitoring": {
    "react": "<AppButton asChild><Link href=\"/collections\">Open demonstration screen</Link></AppButton>",
    "flutter": "AppButton(label: 'Open customer screen', onPressed: () => context.go('/schedule'))"
  },
  "mobile-application": {
    "react": "<AppButton asChild><Link href=\"/login\">Open demonstration screen</Link></AppButton>",
    "flutter": "AppButton(label: 'Open customer screen', onPressed: () => context.go('/login'))"
  },
  "select": {
    "react": "<AppSelect label=\"Payment method\" placeholder=\"Choose a payment method\" value={method} onValueChange={setMethod} options={[{ value: \"cash\", label: \"Cash\" }, { value: \"bank\", label: \"Bank Transfer\" }]} />",
    "flutter": "AppSelect(label: 'Payment method', value: method, options: const ['Cash', 'Bank Transfer'], onChanged: (value) => setState(() => method = value))"
  },
  "top-loader": {
    "react": "{loading && <AppTopLoader label=\"Loading page\" />}",
    "flutter": "if (loading) const AppTopLoader(label: 'Loading page')"
  },
  "skeleton": {
    "react": "<AppPageSkeleton variant=\"workspace\" label=\"Loading page\" />",
    "flutter": "const AppPageSkeleton(variant: AppPageSkeletonVariant.workspace, label: 'Loading page')"
  }
};
