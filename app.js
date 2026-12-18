'use strict';

/* =========================================================================
   FinanceTracker v2

   All data lives in this browser's localStorage. "finance_app_data" and
   "finance_app_lang" are the exact keys the previous version used, so every
   existing person, income and expense loads unchanged. New data (debtors,
   theme, automatic backups) is stored under new keys; nothing old is removed.
   ========================================================================= */

const KEYS = {
    people: 'finance_app_data',
    lang: 'finance_app_lang',
    debtors: 'finance_app_debtors',
    theme: 'finance_app_theme',
    backups: 'finance_app_backups',
    original: 'finance_app_backup_before_v2',
    migrated: 'finance_app_debts_migrated_v2',
    deleted: 'finance_app_deleted',
    installHidden: 'finance_app_install_hidden'
};

const MAX_BACKUPS = 20;

// Data keys for the account that is open. The CEO workspace (and the app with
// no sign-in set up) uses the original keys, so all existing data stays theirs;
// any other account gets its own separate keys on the device.
let keySuffix = '';
const dk = name => KEYS[name] + keySuffix;

// Starter data (seed.js) is used only when nothing is saved yet
const initialData = Array.isArray(window.FINANCE_SEED) ? window.FINANCE_SEED : [];

/* =========================================================================
   Languages
   ========================================================================= */
const LANGS = [
    { code: 'en', name: 'English', short: 'EN' },
    { code: 'ru', name: 'Русский', short: 'RU' },
    { code: 'tg', name: 'Тоҷикӣ', short: 'TJ' },
    { code: 'tr', name: 'Türkçe', short: 'TR' }
];

const NUM_LOCALE = { en: 'en-US', ru: 'ru-RU', tg: 'ru-RU', tr: 'tr-TR' };

const CAL = {
    en: {
        months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
        short: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
        days: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
    },
    ru: {
        months: ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'],
        short: ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'],
        days: ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота']
    },
    tg: {
        months: ['Январ', 'Феврал', 'Март', 'Апрел', 'Май', 'Июн', 'Июл', 'Август', 'Сентябр', 'Октябр', 'Ноябр', 'Декабр'],
        short: ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'],
        days: ['Якшанбе', 'Душанбе', 'Сешанбе', 'Чоршанбе', 'Панҷшанбе', 'Ҷумъа', 'Шанбе']
    },
    tr: {
        months: ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'],
        short: ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'],
        days: ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi']
    }
};

const I18N = {
    en: {
        appName: 'FinanceTracker',
        appTagline: 'Income · Expenses · Debts',
        navDashboard: 'Dashboard',
        navPeople: 'People',
        navDebts: 'Debts',
        navReports: 'Reports',
        navSettings: 'Settings',
        autoSaved: 'All changes are saved automatically',
        savedNow: 'Saved',
        themeToggle: 'Switch theme',
        cur: 'somoni',

        dashTitle: 'Overview',
        dashSub: 'Your complete financial picture at a glance',
        totalIncome: 'Total income',
        totalExpenses: 'Total expenses',
        balance: 'Balance',
        outstandingDebt: 'Outstanding debt',
        totalRepaid: 'Total repaid',
        spent: 'Spent',
        planned: 'Planned',
        chartTitle: 'Income vs expenses — last 12 months',
        recentActivity: 'Recent activity',
        peopleOverview: 'People overview',
        topDebtors: 'Largest outstanding debts',
        viewAll: 'View all',
        income: 'Income',
        expense: 'Expense',
        expenses: 'Expenses',
        noActivity: 'No activity yet',
        noResults: 'Nothing found',
        notFound: 'This record was not found',
        person: 'Person',
        debtor: 'Debtor',

        peopleTitle: 'People',
        peopleSub: 'Track income and expenses for each person separately',
        addPerson: 'Add person',
        editPerson: 'Rename person',
        personName: 'Full name',
        personNamePh: 'e.g. Ali Karimov',
        deletePerson: 'Delete person',
        deletePersonMsg: '{name} and all of their transactions will be deleted. A backup copy is kept in Settings → Automatic backups.',
        searchPeople: 'Search people…',
        noPeople: 'No people yet',
        noPeopleHint: 'Add your first person to start tracking income and expenses.',
        transactionsCount: '{n} transactions',
        transactionsCountOne: '{n} transaction',
        addIncome: 'Add income',
        addExpense: 'Add expense',
        editTransaction: 'Edit transaction',
        newTransaction: 'New transaction',
        type: 'Type',
        amount: 'Amount',
        date: 'Date',
        description: 'Description',
        descriptionPh: 'e.g. Salary, Groceries, Rent…',
        status: 'Status',
        statusSpent: 'Spent',
        statusPlanned: 'Planned',
        note: 'Note',
        notePh: 'Optional',
        optional: 'optional',
        deleteTx: 'Delete transaction',
        deleteTxMsg: 'Delete "{name}" ({amount})?',
        tabTransactions: 'Transactions',
        tabReports: 'Reports',
        tabAnalytics: 'Analytics',
        tabLedger: 'History',
        filterAll: 'All',
        allTime: 'All time',
        searchTx: 'Search transactions…',
        noTx: 'No transactions found',
        noTxHint: 'Add an income or expense to see it here.',
        noDate: 'No date',
        today: 'Today',
        thisMonth: 'This month',
        daily: 'Daily',
        monthly: 'Monthly',
        yearly: 'Yearly',
        period: 'Period',
        count: 'Entries',
        total: 'Total',
        topExpenses: 'Top expense categories',
        topIncome: 'Top income sources',
        clickRowHint: 'Click a row to see its transactions',
        clearFilter: 'Clear filter',
        firstRecord: 'Since {d}',

        debtsTitle: 'Debts',
        debtsSub: 'Track who owes you money and every repayment',
        addDebtor: 'Add debtor',
        editDebtor: 'Edit debtor',
        debtorName: 'Debtor name',
        debtorNamePh: 'e.g. Ali Karimov',
        phone: 'Phone',
        originalDebt: 'Original debt',
        initialDebtAmount: 'Debt amount',
        debtDate: 'Debt date',
        plannedInstallment: 'Planned installment',
        plannedInstallmentHint: 'Expected amount per repayment',
        repaid: 'Repaid',
        remaining: 'Remaining',
        progress: 'Progress',
        recordRepayment: 'Record repayment',
        editRepayment: 'Edit repayment',
        addMoreDebt: 'Add debt',
        editDebtEntry: 'Edit debt entry',
        repayment: 'Repayment',
        debtEntry: 'Debt',
        balanceAfter: 'Balance after',
        searchDebtors: 'Search debtors…',
        active: 'Active',
        paidOff: 'Paid off',
        noDebtors: 'No debtors yet',
        noDebtorsHint: 'Add a person who owes you money to start tracking repayments.',
        deleteDebtor: 'Delete debtor',
        deleteDebtorMsg: '{name} and all debt and repayment records will be deleted. A backup copy is kept in Settings → Automatic backups.',
        deleteEntry: 'Delete entry',
        deleteEntryMsg: 'Delete this {type} entry of {amount}?',
        activeDebtors: 'Active debtors',
        lastPayment: 'Last payment',
        never: 'No payments yet',
        paymentsLeft: '≈ {n} payments of {amount} left',
        paymentsLeftOne: '≈ 1 payment of {amount} left',
        repaidOf: '{a} repaid of {b}',
        exceedsRemaining: 'The amount is larger than the remaining debt ({amount}).',
        loanBelowRepaid: 'The total debt cannot be less than the amount already repaid ({amount}).',
        debtAdded: 'Debt given',
        netChange: 'Change in balance',
        ledgerEmpty: 'No records yet',
        totalLent: 'Total debt given',

        reportsTitle: 'Reports',
        reportsSub: 'Detailed daily, monthly and yearly summaries',
        scopeFinance: 'Income & expenses',
        scopeDebts: 'Debts',
        everyone: 'Everyone',
        allDebtors: 'All debtors',

        settingsTitle: 'Settings',
        settingsSub: 'Language, appearance and your data',
        language: 'Language',
        languageDesc: 'The whole system switches to the selected language instantly.',
        appearance: 'Appearance',
        themeDark: 'Dark',
        themeLight: 'Light',
        dataBackup: 'Data & backup',
        dataInfo: 'Your data is stored in this browser and saved automatically after every change. Download a backup file from time to time to keep an extra copy.',
        downloadBackup: 'Download backup',
        restoreFile: 'Restore from file',
        exportExcel: 'Export to Excel',
        autoBackups: 'Automatic backups',
        autoBackupsInfo: 'A snapshot is taken once a day and before every restore or delete. The latest 20 are kept.',
        restore: 'Restore',
        restoreMsg: 'Replace the current data with the backup from {d}? The current data will be backed up first.',
        restoreDone: 'Data restored',
        importMsg: 'Replace the current data with the contents of this file? The current data will be backed up first.',
        importBad: 'This file is not a valid backup.',
        noBackups: 'No automatic backups yet',
        reasonDaily: 'Daily snapshot',
        reasonImport: 'Before restoring from file',
        reasonRestore: 'Before restoring a backup',
        reasonDelete: 'Before deleting',
        statsPeople: 'People',
        statsTx: 'Transactions',
        statsDebtors: 'Debtors',
        excelLoading: 'The Excel library is still loading, please try again in a moment.',
        xlReport: 'Financial report',
        xlSummary: 'Summary',
        xlLedger: 'Debt history',
        xlGenerated: 'Generated',

        save: 'Save',
        cancel: 'Cancel',
        delete: 'Delete',
        edit: 'Edit',
        back: 'Back',
        required: 'Please fill in this field',
        invalidAmount: 'Enter an amount greater than zero',
        toastSaved: 'Saved',
        toastDeleted: 'Deleted',
        phoneTitle: "Use on your phone",
        phoneDesc: "Install FinanceTracker on your phone's home screen. It opens like a normal app, works without internet, and keeps its data on the phone.",
        installApp: "Install app",
        installedOk: "Installed — works offline",
        installAndroid: "Android (Chrome): menu ⋮ → “Install app” or “Add to Home screen”.",
        installIos: "iPhone (Safari): Share button → “Add to Home Screen”.",
        moveTitle: "Move data between computer and phone",
        moveStep1: "On the device that has the data, tap “Download backup” or “Send backup”.",
        moveStep2: "Send the file to the other device (Telegram, WhatsApp, email or a USB cable).",
        moveStep3: "On the other device, tap “Restore from file” and choose “Combine”. Nothing on that device is lost.",
        sendBackup: "Send backup",
        importTitle: "Import backup",
        modeMerge: "Combine",
        modeReplace: "Replace",
        importBtn: "Import",
        importInfo: "<b>Combine</b> adds everything from the file and keeps everything already here — for each record the newest version wins. <b>Replace</b> makes this device an exact copy of the file. Either way, a backup of the current data is taken first.",
        fileFrom: "File from {d}: {p} people, {t} transactions, {d2} debtors",
        mergeDone: "Combined: {p} people, {t} transactions, {d} debtors",
        login: "Log in",
        logout: "Log out",
        signup: "Create account",
        authEmail: "Gmail address",
        authPassword: "Password",
        forgotPassword: "Forgot password?",
        continueGoogle: "Continue with Google",
        orDivider: "or",
        authTitle: "Welcome to FinanceTracker",
        authSub: "Log in to see your data. It is private and synced between your computer and phone.",
        signupTitle: "Create your account",
        noAccount: "Don't have an account?",
        haveAccount: "Already have an account?",
        passwordHint: "At least 6 characters. Choose a new password for FinanceTracker (not your Gmail password).",
        verifyTitle: "Confirm your email",
        verifyText: "We sent a confirmation link to {email}. Open it (check Spam too), then tap the button below.",
        verifyDone: "I've confirmed it",
        verifyResend: "Send the link again",
        verifySent: "Link sent. Check your inbox and Spam folder.",
        verifyStill: "Not confirmed yet. Open the link in the email first.",
        resetSent: "A password reset link was sent to {email}.",
        enterEmailFirst: "Type your email address first.",
        roleCeo: "CEO",
        roleUser: "Personal account",
        signedInAs: "Signed in as",
        syncSynced: "All changes synced",
        syncSyncing: "Syncing…",
        syncOffline: "Offline. Changes will sync when you are back online.",
        syncError: "Sync problem. Your data is still saved on this device.",
        loadingAccount: "Opening your account…",
        welcomeUser: "Welcome, {name}",
        loggedOut: "You have been logged out.",
        privateNote: "Only you can see your data.",
        loginName: "Email or username",
        sync_off: "Sync off",
        sync_syncing: "Syncing…",
        sync_synced: "Synced",
        sync_offline: "Offline – will sync later",
        sync_error: "Sync problem",
        syncAuthProblem: "the GitHub access key is invalid or expired",
        bundleLoaded: "Your data is loaded: {p} people, {d} debtors.",
        authSubLocal: "Log in to see your data.",
        errLocked: "Too many wrong passwords. Logging in is blocked on this device until {time} (about {n} min).",
        attemptsLeft: "Attempts left: {n}.",
        errLogin: "Wrong email or password.",
        errEmailInUse: "This email already has an account. Log in instead.",
        errWeakPassword: "The password must be at least 6 characters.",
        errBadEmail: "Enter a valid email address.",
        errNetwork: "No internet connection. Connect and try again.",
        errTooMany: "Too many attempts. Wait a few minutes and try again.",
        errDomain: "This website address is not allowed in Firebase yet (Authorized domains).",
        errProvider: "This sign-in method is not turned on in Firebase yet.",
        errPopup: "The Google window was blocked or closed. Try again.",
        errPermission: "Access denied.",
        errGeneric: "Something went wrong. Please try again.",
        downloadApp: "Download app",
        downloadAppShort: "App",
        installBannerTitle: "Get FinanceTracker as an app",
        installBannerText: "Install it on your phone or computer: its own icon, opens instantly, works without internet.",
        installWhy1: "Works without internet",
        installWhy2: "Opens from its own icon, like a normal app",
        installWhy3: "Your data stays on your device",
        howToInstall: "How to install",
        iosStep1: "Tap the Share button (□↑) in Safari.",
        iosStep2: "Scroll down and tap “Add to Home Screen”.",
        iosStep3: "Tap “Add”. The app icon appears on your home screen.",
        iosSafariNote: "On iPhone, open this page in Safari to install it.",
        androidStep1: "Tap the menu ⋮ in the top-right corner of Chrome.",
        androidStep2: "Tap “Install app” (or “Add to Home screen”).",
        androidStep3: "Confirm with “Install”. The app appears with your other apps.",
        desktopStep1: "Click the install icon (⊕) at the right end of the address bar. In Edge you can also open the menu ⋯ → Apps → “Install this site as an app”.",
        desktopStep2: "Click “Install”.",
        desktopStep3: "Nothing to install? It is probably installed already: open FinanceTracker from the Start menu or the desktop.",
        installFileTitle: "This is the copy on your computer",
        installFileText: "You opened FinanceTracker as a file on this computer. Browsers can install apps only from a website, so open the website and install it there. Log in with the same account: it shows the same data (it syncs).",
        openWebsite: "Open the website",
        gotIt: "Got it",
        later: "Not now",
        storageError: 'Could not save! Browser storage is full or blocked. Please download a backup now.'
    },

    ru: {
        appName: 'FinanceTracker',
        appTagline: 'Доходы · Расходы · Долги',
        navDashboard: 'Главная',
        navPeople: 'Люди',
        navDebts: 'Долги',
        navReports: 'Отчёты',
        navSettings: 'Настройки',
        autoSaved: 'Все изменения сохраняются автоматически',
        savedNow: 'Сохранено',
        themeToggle: 'Сменить тему',
        cur: 'сомони',

        dashTitle: 'Обзор',
        dashSub: 'Полная финансовая картина с первого взгляда',
        totalIncome: 'Общий доход',
        totalExpenses: 'Общие расходы',
        balance: 'Баланс',
        outstandingDebt: 'Остаток долгов',
        totalRepaid: 'Всего возвращено',
        spent: 'Потрачено',
        planned: 'Запланировано',
        chartTitle: 'Доходы и расходы — последние 12 месяцев',
        recentActivity: 'Последние операции',
        peopleOverview: 'Обзор по людям',
        topDebtors: 'Крупнейшие долги',
        viewAll: 'Все',
        income: 'Доход',
        expense: 'Расход',
        expenses: 'Расходы',
        noActivity: 'Операций пока нет',
        noResults: 'Ничего не найдено',
        notFound: 'Запись не найдена',
        person: 'Человек',
        debtor: 'Должник',

        peopleTitle: 'Люди',
        peopleSub: 'Учёт доходов и расходов каждого человека отдельно',
        addPerson: 'Добавить человека',
        editPerson: 'Переименовать',
        personName: 'Имя',
        personNamePh: 'напр. Али Каримов',
        deletePerson: 'Удалить человека',
        deletePersonMsg: '{name} и все его операции будут удалены. Резервная копия сохранится в Настройки → Автоматические копии.',
        searchPeople: 'Поиск людей…',
        noPeople: 'Пока никого нет',
        noPeopleHint: 'Добавьте первого человека, чтобы начать учёт доходов и расходов.',
        transactionsCount: 'Операций: {n}',
        addIncome: 'Добавить доход',
        addExpense: 'Добавить расход',
        editTransaction: 'Изменить операцию',
        newTransaction: 'Новая операция',
        type: 'Тип',
        amount: 'Сумма',
        date: 'Дата',
        description: 'Описание',
        descriptionPh: 'напр. Зарплата, Продукты, Аренда…',
        status: 'Статус',
        statusSpent: 'Потрачено',
        statusPlanned: 'Запланировано',
        note: 'Заметка',
        notePh: 'Необязательно',
        optional: 'необязательно',
        deleteTx: 'Удалить операцию',
        deleteTxMsg: 'Удалить «{name}» ({amount})?',
        tabTransactions: 'Операции',
        tabReports: 'Отчёты',
        tabAnalytics: 'Аналитика',
        tabLedger: 'История',
        filterAll: 'Все',
        allTime: 'За всё время',
        searchTx: 'Поиск операций…',
        noTx: 'Операции не найдены',
        noTxHint: 'Добавьте доход или расход, чтобы увидеть его здесь.',
        noDate: 'Без даты',
        today: 'Сегодня',
        thisMonth: 'Этот месяц',
        daily: 'По дням',
        monthly: 'По месяцам',
        yearly: 'По годам',
        period: 'Период',
        count: 'Записей',
        total: 'Итого',
        topExpenses: 'Основные статьи расходов',
        topIncome: 'Основные источники дохода',
        clickRowHint: 'Нажмите на строку, чтобы увидеть операции',
        clearFilter: 'Сбросить фильтр',
        firstRecord: 'С {d}',

        debtsTitle: 'Долги',
        debtsSub: 'Кто вам должен и каждое погашение',
        addDebtor: 'Добавить должника',
        editDebtor: 'Изменить должника',
        debtorName: 'Имя должника',
        debtorNamePh: 'напр. Али Каримов',
        phone: 'Телефон',
        originalDebt: 'Сумма долга',
        initialDebtAmount: 'Сумма долга',
        debtDate: 'Дата долга',
        plannedInstallment: 'Плановый платёж',
        plannedInstallmentHint: 'Ожидаемая сумма одного погашения',
        repaid: 'Возвращено',
        remaining: 'Остаток',
        progress: 'Прогресс',
        recordRepayment: 'Записать погашение',
        editRepayment: 'Изменить погашение',
        addMoreDebt: 'Добавить долг',
        editDebtEntry: 'Изменить запись долга',
        repayment: 'Погашение',
        debtEntry: 'Долг',
        balanceAfter: 'Остаток после',
        searchDebtors: 'Поиск должников…',
        active: 'Активный',
        paidOff: 'Погашен',
        noDebtors: 'Должников пока нет',
        noDebtorsHint: 'Добавьте человека, который вам должен, чтобы отслеживать погашения.',
        deleteDebtor: 'Удалить должника',
        deleteDebtorMsg: '{name} и все записи о долге и погашениях будут удалены. Резервная копия сохранится в Настройки → Автоматические копии.',
        deleteEntry: 'Удалить запись',
        deleteEntryMsg: 'Удалить запись «{type}» на {amount}?',
        activeDebtors: 'Активные должники',
        lastPayment: 'Последний платёж',
        never: 'Платежей пока нет',
        paymentsLeft: '≈ осталось платежей: {n} по {amount}',
        repaidOf: 'Возвращено {a} из {b}',
        exceedsRemaining: 'Сумма больше остатка долга ({amount}).',
        loanBelowRepaid: 'Общая сумма долга не может быть меньше уже возвращённой суммы ({amount}).',
        debtAdded: 'Выдано в долг',
        netChange: 'Изменение остатка',
        ledgerEmpty: 'Записей пока нет',
        totalLent: 'Всего выдано в долг',

        reportsTitle: 'Отчёты',
        reportsSub: 'Подробные сводки по дням, месяцам и годам',
        scopeFinance: 'Доходы и расходы',
        scopeDebts: 'Долги',
        everyone: 'Все люди',
        allDebtors: 'Все должники',

        settingsTitle: 'Настройки',
        settingsSub: 'Язык, оформление и ваши данные',
        language: 'Язык',
        languageDesc: 'Вся система сразу переключается на выбранный язык.',
        appearance: 'Оформление',
        themeDark: 'Тёмная',
        themeLight: 'Светлая',
        dataBackup: 'Данные и резервные копии',
        dataInfo: 'Данные хранятся в этом браузере и сохраняются автоматически после каждого изменения. Время от времени скачивайте резервную копию для надёжности.',
        downloadBackup: 'Скачать копию',
        restoreFile: 'Восстановить из файла',
        exportExcel: 'Экспорт в Excel',
        autoBackups: 'Автоматические копии',
        autoBackupsInfo: 'Снимок создаётся раз в день, а также перед каждым восстановлением или удалением. Хранятся последние 20.',
        restore: 'Восстановить',
        restoreMsg: 'Заменить текущие данные копией от {d}? Сначала будет создана копия текущих данных.',
        restoreDone: 'Данные восстановлены',
        importMsg: 'Заменить текущие данные содержимым этого файла? Сначала будет создана копия текущих данных.',
        importBad: 'Этот файл не является резервной копией.',
        noBackups: 'Автоматических копий пока нет',
        reasonDaily: 'Ежедневный снимок',
        reasonImport: 'Перед восстановлением из файла',
        reasonRestore: 'Перед восстановлением копии',
        reasonDelete: 'Перед удалением',
        statsPeople: 'Люди',
        statsTx: 'Операции',
        statsDebtors: 'Должники',
        excelLoading: 'Библиотека Excel ещё загружается, попробуйте через минуту.',
        xlReport: 'Финансовый отчёт',
        xlSummary: 'Сводка',
        xlLedger: 'История долгов',
        xlGenerated: 'Создано',

        save: 'Сохранить',
        cancel: 'Отмена',
        delete: 'Удалить',
        edit: 'Изменить',
        back: 'Назад',
        required: 'Заполните это поле',
        invalidAmount: 'Введите сумму больше нуля',
        toastSaved: 'Сохранено',
        toastDeleted: 'Удалено',
        phoneTitle: "Использование на телефоне",
        phoneDesc: "Установите FinanceTracker на главный экран телефона. Он открывается как обычное приложение, работает без интернета и хранит данные на телефоне.",
        installApp: "Установить приложение",
        installedOk: "Установлено — работает без интернета",
        installAndroid: "Android (Chrome): меню ⋮ → «Установить приложение» или «Добавить на главный экран».",
        installIos: "iPhone (Safari): кнопка «Поделиться» → «На экран „Домой“».",
        moveTitle: "Перенос данных между компьютером и телефоном",
        moveStep1: "На устройстве с данными нажмите «Скачать копию» или «Отправить копию».",
        moveStep2: "Отправьте файл на другое устройство (Telegram, WhatsApp, почта или USB-кабель).",
        moveStep3: "На другом устройстве нажмите «Восстановить из файла» и выберите «Объединить». На том устройстве ничего не потеряется.",
        sendBackup: "Отправить копию",
        importTitle: "Импорт копии",
        modeMerge: "Объединить",
        modeReplace: "Заменить",
        importBtn: "Импортировать",
        importInfo: "<b>Объединить</b> — добавляет всё из файла и сохраняет всё, что уже есть здесь; для каждой записи остаётся самая новая версия. <b>Заменить</b> — делает это устройство точной копией файла. В обоих случаях сначала создаётся резервная копия текущих данных.",
        fileFrom: "Файл от {d}: людей — {p}, операций — {t}, должников — {d2}",
        mergeDone: "Объединено: людей — {p}, операций — {t}, должников — {d}",
        login: "Войти",
        logout: "Выйти",
        signup: "Создать аккаунт",
        authEmail: "Адрес Gmail",
        authPassword: "Пароль",
        forgotPassword: "Забыли пароль?",
        continueGoogle: "Войти через Google",
        orDivider: "или",
        authTitle: "Добро пожаловать в FinanceTracker",
        authSub: "Войдите, чтобы увидеть свои данные. Они закрыты от других и синхронизируются между компьютером и телефоном.",
        signupTitle: "Создайте аккаунт",
        noAccount: "Нет аккаунта?",
        haveAccount: "Уже есть аккаунт?",
        passwordHint: "Минимум 6 символов. Придумайте новый пароль для FinanceTracker (не пароль от Gmail).",
        verifyTitle: "Подтвердите email",
        verifyText: "Мы отправили ссылку для подтверждения на {email}. Откройте её (проверьте и «Спам»), затем нажмите кнопку ниже.",
        verifyDone: "Я подтвердил",
        verifyResend: "Отправить ссылку ещё раз",
        verifySent: "Ссылка отправлена. Проверьте входящие и «Спам».",
        verifyStill: "Ещё не подтверждено. Сначала откройте ссылку в письме.",
        resetSent: "Ссылка для сброса пароля отправлена на {email}.",
        enterEmailFirst: "Сначала введите адрес почты.",
        roleCeo: "CEO",
        roleUser: "Личный аккаунт",
        signedInAs: "Вы вошли как",
        syncSynced: "Все изменения синхронизированы",
        syncSyncing: "Синхронизация…",
        syncOffline: "Нет интернета. Изменения синхронизируются, когда он появится.",
        syncError: "Ошибка синхронизации. Данные сохранены на этом устройстве.",
        loadingAccount: "Открываем ваш аккаунт…",
        welcomeUser: "Добро пожаловать, {name}",
        loggedOut: "Вы вышли из аккаунта.",
        privateNote: "Ваши данные видите только вы.",
        loginName: "Email или имя пользователя",
        sync_off: "Синхронизация выкл.",
        sync_syncing: "Синхронизация…",
        sync_synced: "Синхронизировано",
        sync_offline: "Нет сети – синхронизируется позже",
        sync_error: "Ошибка синхронизации",
        syncAuthProblem: "ключ доступа GitHub недействителен или истёк",
        bundleLoaded: "Ваши данные загружены: людей — {p}, должников — {d}.",
        authSubLocal: "Войдите, чтобы увидеть свои данные.",
        errLocked: "Слишком много неверных паролей. Вход на этом устройстве заблокирован до {time} (примерно {n} мин).",
        attemptsLeft: "Осталось попыток: {n}.",
        errLogin: "Неверный email или пароль.",
        errEmailInUse: "Аккаунт с этим email уже есть. Войдите.",
        errWeakPassword: "Пароль должен быть не короче 6 символов.",
        errBadEmail: "Введите правильный адрес почты.",
        errNetwork: "Нет интернета. Подключитесь и попробуйте снова.",
        errTooMany: "Слишком много попыток. Подождите несколько минут.",
        errDomain: "Этот адрес сайта ещё не разрешён в Firebase (Authorized domains).",
        errProvider: "Этот способ входа ещё не включён в Firebase.",
        errPopup: "Окно Google было заблокировано или закрыто. Попробуйте ещё раз.",
        errPermission: "Доступ запрещён.",
        errGeneric: "Что-то пошло не так. Попробуйте ещё раз.",
        downloadApp: "Скачать приложение",
        downloadAppShort: "Приложение",
        installBannerTitle: "Установите FinanceTracker как приложение",
        installBannerText: "Установите на телефон или компьютер: своя иконка, мгновенный запуск, работа без интернета.",
        installWhy1: "Работает без интернета",
        installWhy2: "Открывается со своей иконки, как обычное приложение",
        installWhy3: "Данные остаются на вашем устройстве",
        howToInstall: "Как установить",
        iosStep1: "Нажмите кнопку «Поделиться» (□↑) в Safari.",
        iosStep2: "Прокрутите вниз и нажмите «На экран „Домой“».",
        iosStep3: "Нажмите «Добавить». Иконка приложения появится на главном экране.",
        iosSafariNote: "На iPhone откройте эту страницу в Safari, чтобы установить.",
        androidStep1: "Нажмите меню ⋮ в правом верхнем углу Chrome.",
        androidStep2: "Нажмите «Установить приложение» (или «Добавить на главный экран»).",
        androidStep3: "Подтвердите «Установить». Приложение появится среди других приложений.",
        desktopStep1: "Нажмите значок установки (⊕) справа в адресной строке. В Edge также можно открыть меню ⋯ → Приложения → «Установить этот сайт как приложение».",
        desktopStep2: "Нажмите «Установить».",
        desktopStep3: "Нечего устанавливать? Скорее всего, приложение уже установлено: откройте FinanceTracker из меню «Пуск» или с рабочего стола.",
        installFileTitle: "Это копия на вашем компьютере",
        installFileText: "Вы открыли FinanceTracker как файл на этом компьютере. Браузеры устанавливают приложения только с сайта, поэтому откройте сайт и установите его там. Войдите в тот же аккаунт — там те же данные (они синхронизируются).",
        openWebsite: "Открыть сайт",
        gotIt: "Понятно",
        later: "Не сейчас",
        storageError: 'Не удалось сохранить! Хранилище браузера заполнено или заблокировано. Скачайте резервную копию.'
    },

    tg: {
        appName: 'FinanceTracker',
        appTagline: 'Даромад · Хароҷот · Қарзҳо',
        navDashboard: 'Асосӣ',
        navPeople: 'Шахсон',
        navDebts: 'Қарзҳо',
        navReports: 'Ҳисоботҳо',
        navSettings: 'Танзимот',
        autoSaved: 'Ҳама тағйирот худкор сабт мешаванд',
        savedNow: 'Сабт шуд',
        themeToggle: 'Иваз кардани мавзӯъ',
        cur: 'сомонӣ',

        dashTitle: 'Шарҳи умумӣ',
        dashSub: 'Ҳолати пурраи молиявии шумо дар як нигоҳ',
        totalIncome: 'Ҷамъи даромад',
        totalExpenses: 'Ҷамъи хароҷот',
        balance: 'Бақия',
        outstandingDebt: 'Қарзи боқимонда',
        totalRepaid: 'Ҷамъи баргардонидашуда',
        spent: 'Сарф шуд',
        planned: 'Нақшавӣ',
        chartTitle: 'Даромад ва хароҷот — 12 моҳи охир',
        recentActivity: 'Амалиётҳои охирин',
        peopleOverview: 'Шарҳ аз рӯи шахсон',
        topDebtors: 'Қарзҳои калонтарин',
        viewAll: 'Ҳама',
        income: 'Даромад',
        expense: 'Хароҷот',
        expenses: 'Хароҷот',
        noActivity: 'Ҳоло амалиёт нест',
        noResults: 'Чизе ёфт нашуд',
        notFound: 'Ин сабт ёфт нашуд',
        person: 'Шахс',
        debtor: 'Қарздор',

        peopleTitle: 'Шахсон',
        peopleSub: 'Даромад ва хароҷоти ҳар шахсро алоҳида ҳисоб кунед',
        addPerson: 'Иловаи шахс',
        editPerson: 'Тағйири ном',
        personName: 'Ном',
        personNamePh: 'масалан, Алӣ Каримов',
        deletePerson: 'Нест кардани шахс',
        deletePersonMsg: '{name} ва ҳамаи амалиётҳояш нест карда мешаванд. Нусхаи захиравӣ дар Танзимот → Нусхаҳои худкор нигоҳ дошта мешавад.',
        searchPeople: 'Ҷустуҷӯи шахсон…',
        noPeople: 'Ҳоло шахс нест',
        noPeopleHint: 'Барои оғози ҳисоби даромад ва хароҷот шахси аввалро илова кунед.',
        transactionsCount: 'Амалиётҳо: {n}',
        addIncome: 'Иловаи даромад',
        addExpense: 'Иловаи хароҷот',
        editTransaction: 'Таҳрири амалиёт',
        newTransaction: 'Амалиёти нав',
        type: 'Навъ',
        amount: 'Маблағ',
        date: 'Сана',
        description: 'Тавсиф',
        descriptionPh: 'масалан, Маош, Маҳсулот, Иҷора…',
        status: 'Ҳолат',
        statusSpent: 'Сарф шуд',
        statusPlanned: 'Нақшавӣ',
        note: 'Эзоҳ',
        notePh: 'Ихтиёрӣ',
        optional: 'ихтиёрӣ',
        deleteTx: 'Нест кардани амалиёт',
        deleteTxMsg: '«{name}» ({amount}) нест карда шавад?',
        tabTransactions: 'Амалиётҳо',
        tabReports: 'Ҳисоботҳо',
        tabAnalytics: 'Таҳлил',
        tabLedger: 'Таърих',
        filterAll: 'Ҳама',
        allTime: 'Тамоми давра',
        searchTx: 'Ҷустуҷӯи амалиётҳо…',
        noTx: 'Амалиёт ёфт нашуд',
        noTxHint: 'Даромад ё хароҷот илова кунед, то онро дар ин ҷо бинед.',
        noDate: 'Бе сана',
        today: 'Имрӯз',
        thisMonth: 'Ҳамин моҳ',
        daily: 'Рӯзона',
        monthly: 'Моҳона',
        yearly: 'Солона',
        period: 'Давра',
        count: 'Сабтҳо',
        total: 'Ҳамагӣ',
        topExpenses: 'Хароҷоти асосӣ',
        topIncome: 'Манбаъҳои асосии даромад',
        clickRowHint: 'Барои дидани амалиётҳо сатрро пахш кунед',
        clearFilter: 'Тоза кардани филтр',
        firstRecord: 'Аз {d}',

        debtsTitle: 'Қарзҳо',
        debtsSub: 'Кӣ ба шумо қарздор аст ва ҳар як пардохти он',
        addDebtor: 'Иловаи қарздор',
        editDebtor: 'Таҳрири қарздор',
        debtorName: 'Номи қарздор',
        debtorNamePh: 'масалан, Алӣ Каримов',
        phone: 'Телефон',
        originalDebt: 'Маблағи қарз',
        initialDebtAmount: 'Маблағи қарз',
        debtDate: 'Санаи қарз',
        plannedInstallment: 'Пардохти нақшавӣ',
        plannedInstallmentHint: 'Маблағи интизории як пардохт',
        repaid: 'Баргардонида шуд',
        remaining: 'Боқимонда',
        progress: 'Пешрафт',
        recordRepayment: 'Сабти пардохт',
        editRepayment: 'Таҳрири пардохт',
        addMoreDebt: 'Иловаи қарз',
        editDebtEntry: 'Таҳрири сабти қарз',
        repayment: 'Пардохт',
        debtEntry: 'Қарз',
        balanceAfter: 'Боқимонда баъд',
        searchDebtors: 'Ҷустуҷӯи қарздорон…',
        active: 'Фаъол',
        paidOff: 'Пурра пардохт шуд',
        noDebtors: 'Ҳоло қарздор нест',
        noDebtorsHint: 'Шахсеро, ки ба шумо қарздор аст, илова кунед, то пардохтҳоро пайгирӣ кунед.',
        deleteDebtor: 'Нест кардани қарздор',
        deleteDebtorMsg: '{name} бо ҳамаи сабтҳои қарз ва пардохт нест карда мешавад. Нусхаи захиравӣ дар Танзимот → Нусхаҳои худкор нигоҳ дошта мешавад.',
        deleteEntry: 'Нест кардани сабт',
        deleteEntryMsg: 'Сабти «{type}» ба маблағи {amount} нест карда шавад?',
        activeDebtors: 'Қарздорони фаъол',
        lastPayment: 'Пардохти охирин',
        never: 'Ҳоло пардохт нест',
        paymentsLeft: '≈ {n} пардохт аз {amount} боқӣ мондааст',
        repaidOf: '{a} аз {b} баргардонида шуд',
        exceedsRemaining: 'Маблағ аз қарзи боқимонда ({amount}) зиёд аст.',
        loanBelowRepaid: 'Маблағи умумии қарз аз маблағи аллакай баргардонидашуда ({amount}) кам буда наметавонад.',
        debtAdded: 'Қарз дода шуд',
        netChange: 'Тағйири боқимонда',
        ledgerEmpty: 'Ҳоло сабт нест',
        totalLent: 'Ҷамъи қарзи додашуда',

        reportsTitle: 'Ҳисоботҳо',
        reportsSub: 'Ҷамъбасти муфассали рӯзона, моҳона ва солона',
        scopeFinance: 'Даромад ва хароҷот',
        scopeDebts: 'Қарзҳо',
        everyone: 'Ҳамаи шахсон',
        allDebtors: 'Ҳамаи қарздорон',

        settingsTitle: 'Танзимот',
        settingsSub: 'Забон, намуди зоҳирӣ ва маълумоти шумо',
        language: 'Забон',
        languageDesc: 'Тамоми система фавран ба забони интихобшуда мегузарад.',
        appearance: 'Намуди зоҳирӣ',
        themeDark: 'Торик',
        themeLight: 'Равшан',
        dataBackup: 'Маълумот ва нусхаи захиравӣ',
        dataInfo: 'Маълумоти шумо дар ҳамин браузер нигоҳ дошта мешавад ва пас аз ҳар тағйирот худкор сабт мешавад. Барои эҳтиёт гоҳ-гоҳ нусхаи захиравиро боргирӣ кунед.',
        downloadBackup: 'Боргирии нусха',
        restoreFile: 'Барқарор аз файл',
        exportExcel: 'Содирот ба Excel',
        autoBackups: 'Нусхаҳои худкор',
        autoBackupsInfo: 'Нусха рӯзе як маротиба ва пеш аз ҳар барқарорсозӣ ё несткунӣ сохта мешавад. 20-тои охирин нигоҳ дошта мешаванд.',
        restore: 'Барқарор кардан',
        restoreMsg: 'Маълумоти ҷориро бо нусхаи {d} иваз кунем? Аввал аз маълумоти ҷорӣ нусха гирифта мешавад.',
        restoreDone: 'Маълумот барқарор шуд',
        importMsg: 'Маълумоти ҷориро бо мундариҷаи ин файл иваз кунем? Аввал аз маълумоти ҷорӣ нусха гирифта мешавад.',
        importBad: 'Ин файл нусхаи захиравии дуруст нест.',
        noBackups: 'Ҳоло нусхаи худкор нест',
        reasonDaily: 'Нусхаи рӯзона',
        reasonImport: 'Пеш аз барқарорсозӣ аз файл',
        reasonRestore: 'Пеш аз барқарорсозии нусха',
        reasonDelete: 'Пеш аз несткунӣ',
        statsPeople: 'Шахсон',
        statsTx: 'Амалиётҳо',
        statsDebtors: 'Қарздорон',
        excelLoading: 'Китобхонаи Excel ҳоло бор мешавад, лутфан пас аз лаҳзае боз кӯшиш кунед.',
        xlReport: 'Ҳисоботи молиявӣ',
        xlSummary: 'Хулоса',
        xlLedger: 'Таърихи қарзҳо',
        xlGenerated: 'Сохта шуд',

        save: 'Сабт кардан',
        cancel: 'Бекор кардан',
        delete: 'Нест кардан',
        edit: 'Таҳрир',
        back: 'Бозгашт',
        required: 'Ин майдонро пур кунед',
        invalidAmount: 'Маблағи аз сифр зиёдро ворид кунед',
        toastSaved: 'Сабт шуд',
        toastDeleted: 'Нест карда шуд',
        phoneTitle: "Истифода дар телефон",
        phoneDesc: "FinanceTracker-ро ба экрани асосии телефон насб кунед. Он мисли барномаи оддӣ кушода мешавад, бе интернет кор мекунад ва маълумотро дар телефон нигоҳ медорад.",
        installApp: "Насб кардани барнома",
        installedOk: "Насб шудааст — бе интернет кор мекунад",
        installAndroid: "Android (Chrome): менюи ⋮ → «Install app / Установить приложение» ё «Add to Home screen / Добавить на главный экран».",
        installIos: "iPhone (Safari): тугмаи «Share / Поделиться» → «Add to Home Screen / На экран „Домой“».",
        moveTitle: "Интиқоли маълумот байни компютер ва телефон",
        moveStep1: "Дар дастгоҳе, ки маълумот дорад, «Боргирии нусха» ё «Фиристодани нусха»-ро пахш кунед.",
        moveStep2: "Файлро ба дастгоҳи дигар фиристед (Telegram, WhatsApp, почтаи электронӣ ё сими USB).",
        moveStep3: "Дар дастгоҳи дигар «Барқарор аз файл»-ро пахш карда, «Якҷоя кардан»-ро интихоб кунед. Дар он дастгоҳ ҳеҷ чиз гум намешавад.",
        sendBackup: "Фиристодани нусха",
        importTitle: "Воридоти нусха",
        modeMerge: "Якҷоя кардан",
        modeReplace: "Иваз кардан",
        importBtn: "Ворид кардан",
        importInfo: "<b>Якҷоя кардан</b> — ҳама чизро аз файл илова мекунад ва ҳар чизе, ки дар ин ҷо ҳаст, нигоҳ медорад; аз ҳар сабт версияи навтарин мемонад. <b>Иваз кардан</b> — ин дастгоҳро нусхаи айнии файл мегардонад. Дар ҳар ду ҳолат аввал аз маълумоти ҷорӣ нусхаи захиравӣ гирифта мешавад.",
        fileFrom: "Файл аз {d}: шахсон — {p}, амалиётҳо — {t}, қарздорон — {d2}",
        mergeDone: "Якҷоя шуд: шахсон — {p}, амалиётҳо — {t}, қарздорон — {d}",
        login: "Ворид шудан",
        logout: "Баромадан",
        signup: "Сохтани аккаунт",
        authEmail: "Суроғаи Gmail",
        authPassword: "Парол",
        forgotPassword: "Паролро фаромӯш кардед?",
        continueGoogle: "Ворид шудан бо Google",
        orDivider: "ё",
        authTitle: "Хуш омадед ба FinanceTracker",
        authSub: "Барои дидани маълумоти худ ворид шавед. Он махфӣ аст ва байни компютер ва телефон ҳамоҳанг мешавад.",
        signupTitle: "Аккаунт созед",
        noAccount: "Аккаунт надоред?",
        haveAccount: "Аллакай аккаунт доред?",
        passwordHint: "Ҳадди ақал 6 аломат. Барои FinanceTracker пароли нав интихоб кунед (на пароли Gmail).",
        verifyTitle: "Почтаро тасдиқ кунед",
        verifyText: "Мо ба {email} пайванди тасдиқ фиристодем. Онро кушоед («Спам»-ро ҳам санҷед), баъд тугмаи зерро пахш кунед.",
        verifyDone: "Ман тасдиқ кардам",
        verifyResend: "Пайвандро боз фиристодан",
        verifySent: "Пайванд фиристода шуд. Қуттии почта ва «Спам»-ро санҷед.",
        verifyStill: "Ҳанӯз тасдиқ нашудааст. Аввал пайвандро дар мактуб кушоед.",
        resetSent: "Пайванди барқарор кардани парол ба {email} фиристода шуд.",
        enterEmailFirst: "Аввал суроғаи почтаро нависед.",
        roleCeo: "CEO",
        roleUser: "Аккаунти шахсӣ",
        signedInAs: "Шумо ворид шудед ҳамчун",
        syncSynced: "Ҳамаи тағйирот ҳамоҳанг шуд",
        syncSyncing: "Ҳамоҳангсозӣ…",
        syncOffline: "Интернет нест. Тағйирот баъд аз пайдо шудани интернет ҳамоҳанг мешавад.",
        syncError: "Хатои ҳамоҳангсозӣ. Маълумот дар ин дастгоҳ нигоҳ дошта шудааст.",
        loadingAccount: "Аккаунти шумо кушода мешавад…",
        welcomeUser: "Хуш омадед, {name}",
        loggedOut: "Шумо аз аккаунт баромадед.",
        privateNote: "Маълумоти шуморо танҳо шумо мебинед.",
        loginName: "Email ё номи корбар",
        sync_off: "Ҳамоҳангсозӣ хомӯш",
        sync_syncing: "Ҳамоҳангсозӣ…",
        sync_synced: "Ҳамоҳанг шуд",
        sync_offline: "Интернет нест – баъдтар ҳамоҳанг мешавад",
        sync_error: "Хатои ҳамоҳангсозӣ",
        syncAuthProblem: "калиди дастрасии GitHub нодуруст ё мӯҳлаташ гузаштааст",
        bundleLoaded: "Маълумоти шумо бор шуд: одамон — {p}, қарздорон — {d}.",
        authSubLocal: "Барои дидани маълумоти худ ворид шавед.",
        errLocked: "Пароли нодуруст аз ҳад зиёд ворид шуд. Воридшавӣ дар ин дастгоҳ то соати {time} (тақрибан {n} дақ.) баста шуд.",
        attemptsLeft: "Кӯшишҳои боқимонда: {n}.",
        errLogin: "Email ё парол нодуруст аст.",
        errEmailInUse: "Бо ин email аллакай аккаунт ҳаст. Ворид шавед.",
        errWeakPassword: "Парол бояд ҳадди ақал 6 аломат бошад.",
        errBadEmail: "Суроғаи почтаи дурустро нависед.",
        errNetwork: "Интернет нест. Пайваст шуда, боз кӯшиш кунед.",
        errTooMany: "Кӯшишҳо зиёд шуданд. Якчанд дақиқа интизор шавед.",
        errDomain: "Ин суроғаи сайт ҳанӯз дар Firebase иҷозат дода нашудааст (Authorized domains).",
        errProvider: "Ин усули воридшавӣ дар Firebase ҳанӯз фаъол нест.",
        errPopup: "Равзанаи Google баста ё манъ шуд. Боз кӯшиш кунед.",
        errPermission: "Дастрасӣ манъ аст.",
        errGeneric: "Хатое рух дод. Боз кӯшиш кунед.",
        downloadApp: "Боргирии барнома",
        downloadAppShort: "Барнома",
        installBannerTitle: "FinanceTracker-ро ҳамчун барнома насб кунед",
        installBannerText: "Онро ба телефон ё компютер насб кунед: нишонаи худ, зуд кушода мешавад, бе интернет кор мекунад.",
        installWhy1: "Бе интернет кор мекунад",
        installWhy2: "Аз нишонаи худ мисли барномаи оддӣ кушода мешавад",
        installWhy3: "Маълумоти шумо дар дастгоҳи шумо мемонад",
        howToInstall: "Чӣ тавр насб кардан",
        iosStep1: "Дар Safari тугмаи «Share / Поделиться» (□↑)-ро пахш кунед.",
        iosStep2: "Ба поён ҳаракат карда, «Add to Home Screen / На экран „Домой“»-ро пахш кунед.",
        iosStep3: "«Add / Добавить»-ро пахш кунед. Нишонаи барнома дар экрани асосӣ пайдо мешавад.",
        iosSafariNote: "Дар iPhone барои насб ин саҳифаро дар Safari кушоед.",
        androidStep1: "Менюи ⋮-ро дар кунҷи болои рости Chrome пахш кунед.",
        androidStep2: "«Install app / Установить приложение» (ё «Добавить на главный экран»)-ро пахш кунед.",
        androidStep3: "Бо «Install / Установить» тасдиқ кунед. Барнома дар қатори дигар барномаҳо пайдо мешавад.",
        desktopStep1: "Нишонаи насб (⊕)-ро дар охири рости сатри суроға пахш кунед. Дар Edge инчунин метавонед менюи ⋯ → Барномаҳо (Apps) → «Насб кардани ин сайт ҳамчун барнома»-ро кушоед.",
        desktopStep2: "«Install / Установить»-ро пахш кунед.",
        desktopStep3: "Чизе барои насб нест? Эҳтимол барнома аллакай насб шудааст: FinanceTracker-ро аз менюи «Пуск» ё мизи корӣ кушоед.",
        installFileTitle: "Ин нусха дар компютери шумост",
        installFileText: "Шумо FinanceTracker-ро ҳамчун файл дар ин компютер кушодед. Браузерҳо барномаро танҳо аз сайт насб мекунанд, бинобар ин сайтро кушоед ва аз он ҷо насб кунед. Бо ҳамон аккаунт ворид шавед: дар он ҷо ҳамон маълумот ҳаст (ҳамоҳанг мешавад).",
        openWebsite: "Кушодани сайт",
        gotIt: "Фаҳмо",
        later: "Ҳоло не",
        storageError: 'Сабт нашуд! Хотираи браузер пур ё баста аст. Ҳозир нусхаи захиравиро боргирӣ кунед.'
    },

    tr: {
        appName: 'FinanceTracker',
        appTagline: 'Gelir · Gider · Borçlar',
        navDashboard: 'Ana Sayfa',
        navPeople: 'Kişiler',
        navDebts: 'Borçlar',
        navReports: 'Raporlar',
        navSettings: 'Ayarlar',
        autoSaved: 'Tüm değişiklikler otomatik olarak kaydedilir',
        savedNow: 'Kaydedildi',
        themeToggle: 'Temayı değiştir',
        cur: 'somoni',

        dashTitle: 'Genel Bakış',
        dashSub: 'Finansal durumunuzun tamamı tek bakışta',
        totalIncome: 'Toplam gelir',
        totalExpenses: 'Toplam gider',
        balance: 'Bakiye',
        outstandingDebt: 'Kalan borç',
        totalRepaid: 'Toplam geri ödenen',
        spent: 'Harcandı',
        planned: 'Planlanan',
        chartTitle: 'Gelir ve gider — son 12 ay',
        recentActivity: 'Son işlemler',
        peopleOverview: 'Kişilere göre özet',
        topDebtors: 'En büyük kalan borçlar',
        viewAll: 'Tümü',
        income: 'Gelir',
        expense: 'Gider',
        expenses: 'Giderler',
        noActivity: 'Henüz işlem yok',
        noResults: 'Sonuç bulunamadı',
        notFound: 'Bu kayıt bulunamadı',
        person: 'Kişi',
        debtor: 'Borçlu',

        peopleTitle: 'Kişiler',
        peopleSub: 'Her kişinin gelir ve giderlerini ayrı ayrı takip edin',
        addPerson: 'Kişi ekle',
        editPerson: 'Yeniden adlandır',
        personName: 'Ad Soyad',
        personNamePh: 'ör. Ali Karimov',
        deletePerson: 'Kişiyi sil',
        deletePersonMsg: '{name} ve tüm işlemleri silinecek. Bir yedek kopya Ayarlar → Otomatik yedekler bölümünde saklanır.',
        searchPeople: 'Kişi ara…',
        noPeople: 'Henüz kişi yok',
        noPeopleHint: 'Gelir ve gider takibine başlamak için ilk kişiyi ekleyin.',
        transactionsCount: '{n} işlem',
        addIncome: 'Gelir ekle',
        addExpense: 'Gider ekle',
        editTransaction: 'İşlemi düzenle',
        newTransaction: 'Yeni işlem',
        type: 'Tür',
        amount: 'Tutar',
        date: 'Tarih',
        description: 'Açıklama',
        descriptionPh: 'ör. Maaş, Market, Kira…',
        status: 'Durum',
        statusSpent: 'Harcandı',
        statusPlanned: 'Planlanan',
        note: 'Not',
        notePh: 'İsteğe bağlı',
        optional: 'isteğe bağlı',
        deleteTx: 'İşlemi sil',
        deleteTxMsg: '"{name}" ({amount}) silinsin mi?',
        tabTransactions: 'İşlemler',
        tabReports: 'Raporlar',
        tabAnalytics: 'Analiz',
        tabLedger: 'Geçmiş',
        filterAll: 'Tümü',
        allTime: 'Tüm zamanlar',
        searchTx: 'İşlem ara…',
        noTx: 'İşlem bulunamadı',
        noTxHint: 'Burada görmek için bir gelir veya gider ekleyin.',
        noDate: 'Tarihsiz',
        today: 'Bugün',
        thisMonth: 'Bu ay',
        daily: 'Günlük',
        monthly: 'Aylık',
        yearly: 'Yıllık',
        period: 'Dönem',
        count: 'Kayıt',
        total: 'Toplam',
        topExpenses: 'En büyük gider kalemleri',
        topIncome: 'En büyük gelir kaynakları',
        clickRowHint: 'İşlemleri görmek için bir satıra tıklayın',
        clearFilter: 'Filtreyi temizle',
        firstRecord: '{d} tarihinden beri',

        debtsTitle: 'Borçlar',
        debtsSub: 'Size kimin borçlu olduğunu ve her geri ödemeyi takip edin',
        addDebtor: 'Borçlu ekle',
        editDebtor: 'Borçluyu düzenle',
        debtorName: 'Borçlu adı',
        debtorNamePh: 'ör. Ali Karimov',
        phone: 'Telefon',
        originalDebt: 'Asıl borç',
        initialDebtAmount: 'Borç tutarı',
        debtDate: 'Borç tarihi',
        plannedInstallment: 'Planlanan taksit',
        plannedInstallmentHint: 'Her geri ödemede beklenen tutar',
        repaid: 'Geri ödenen',
        remaining: 'Kalan',
        progress: 'İlerleme',
        recordRepayment: 'Geri ödeme kaydet',
        editRepayment: 'Geri ödemeyi düzenle',
        addMoreDebt: 'Borç ekle',
        editDebtEntry: 'Borç kaydını düzenle',
        repayment: 'Geri ödeme',
        debtEntry: 'Borç',
        balanceAfter: 'Sonraki bakiye',
        searchDebtors: 'Borçlu ara…',
        active: 'Aktif',
        paidOff: 'Ödendi',
        noDebtors: 'Henüz borçlu yok',
        noDebtorsHint: 'Geri ödemeleri takip etmek için size borçlu olan bir kişiyi ekleyin.',
        deleteDebtor: 'Borçluyu sil',
        deleteDebtorMsg: '{name} tüm borç ve geri ödeme kayıtlarıyla birlikte silinecek. Bir yedek kopya Ayarlar → Otomatik yedekler bölümünde saklanır.',
        deleteEntry: 'Kaydı sil',
        deleteEntryMsg: '{amount} tutarındaki bu {type} kaydı silinsin mi?',
        activeDebtors: 'Aktif borçlular',
        lastPayment: 'Son ödeme',
        never: 'Henüz ödeme yok',
        paymentsLeft: '≈ {amount} tutarında {n} ödeme kaldı',
        repaidOf: '{b} borcun {a} kadarı ödendi',
        exceedsRemaining: 'Tutar kalan borçtan ({amount}) büyük.',
        loanBelowRepaid: 'Toplam borç, zaten geri ödenmiş tutardan ({amount}) az olamaz.',
        debtAdded: 'Verilen borç',
        netChange: 'Bakiye değişimi',
        ledgerEmpty: 'Henüz kayıt yok',
        totalLent: 'Toplam verilen borç',

        reportsTitle: 'Raporlar',
        reportsSub: 'Ayrıntılı günlük, aylık ve yıllık özetler',
        scopeFinance: 'Gelir ve gider',
        scopeDebts: 'Borçlar',
        everyone: 'Herkes',
        allDebtors: 'Tüm borçlular',

        settingsTitle: 'Ayarlar',
        settingsSub: 'Dil, görünüm ve verileriniz',
        language: 'Dil',
        languageDesc: 'Tüm sistem seçilen dile anında geçer.',
        appearance: 'Görünüm',
        themeDark: 'Koyu',
        themeLight: 'Açık',
        dataBackup: 'Veri ve yedekleme',
        dataInfo: 'Verileriniz bu tarayıcıda saklanır ve her değişiklikten sonra otomatik olarak kaydedilir. Ek bir kopya için zaman zaman yedek dosyası indirin.',
        downloadBackup: 'Yedeği indir',
        restoreFile: 'Dosyadan geri yükle',
        exportExcel: "Excel'e aktar",
        autoBackups: 'Otomatik yedekler',
        autoBackupsInfo: 'Günde bir kez ve her geri yükleme veya silme işleminden önce anlık görüntü alınır. Son 20 tanesi saklanır.',
        restore: 'Geri yükle',
        restoreMsg: 'Mevcut veriler {d} tarihli yedekle değiştirilsin mi? Önce mevcut verilerin yedeği alınacak.',
        restoreDone: 'Veriler geri yüklendi',
        importMsg: 'Mevcut veriler bu dosyanın içeriğiyle değiştirilsin mi? Önce mevcut verilerin yedeği alınacak.',
        importBad: 'Bu dosya geçerli bir yedek değil.',
        noBackups: 'Henüz otomatik yedek yok',
        reasonDaily: 'Günlük yedek',
        reasonImport: 'Dosyadan geri yüklemeden önce',
        reasonRestore: 'Yedeği geri yüklemeden önce',
        reasonDelete: 'Silmeden önce',
        statsPeople: 'Kişiler',
        statsTx: 'İşlemler',
        statsDebtors: 'Borçlular',
        excelLoading: 'Excel kütüphanesi hâlâ yükleniyor, lütfen birazdan tekrar deneyin.',
        xlReport: 'Finansal rapor',
        xlSummary: 'Özet',
        xlLedger: 'Borç geçmişi',
        xlGenerated: 'Oluşturuldu',

        save: 'Kaydet',
        cancel: 'İptal',
        delete: 'Sil',
        edit: 'Düzenle',
        back: 'Geri',
        required: 'Lütfen bu alanı doldurun',
        invalidAmount: 'Sıfırdan büyük bir tutar girin',
        toastSaved: 'Kaydedildi',
        toastDeleted: 'Silindi',
        phoneTitle: "Telefonda kullan",
        phoneDesc: "FinanceTracker'ı telefonunuzun ana ekranına yükleyin. Normal bir uygulama gibi açılır, internetsiz çalışır ve verilerini telefonda saklar.",
        installApp: "Uygulamayı yükle",
        installedOk: "Yüklendi — internetsiz çalışır",
        installAndroid: "Android (Chrome): ⋮ menüsü → “Uygulamayı yükle” veya “Ana ekrana ekle”.",
        installIos: "iPhone (Safari): Paylaş düğmesi → “Ana Ekrana Ekle”.",
        moveTitle: "Bilgisayar ile telefon arasında veri aktarımı",
        moveStep1: "Verilerin olduğu cihazda “Yedeği indir” veya “Yedeği gönder”e dokunun.",
        moveStep2: "Dosyayı diğer cihaza gönderin (Telegram, WhatsApp, e-posta veya USB kablosu).",
        moveStep3: "Diğer cihazda “Dosyadan geri yükle”ye dokunun ve “Birleştir”i seçin. O cihazdaki hiçbir şey kaybolmaz.",
        sendBackup: "Yedeği gönder",
        importTitle: "Yedeği içe aktar",
        modeMerge: "Birleştir",
        modeReplace: "Değiştir",
        importBtn: "İçe aktar",
        importInfo: "<b>Birleştir</b> dosyadaki her şeyi ekler ve burada zaten olan her şeyi korur; her kaydın en yeni sürümü kalır. <b>Değiştir</b> bu cihazı dosyanın birebir kopyası yapar. Her iki durumda da önce mevcut verilerin yedeği alınır.",
        fileFrom: "{d} tarihli dosya: {p} kişi, {t} işlem, {d2} borçlu",
        mergeDone: "Birleştirildi: {p} kişi, {t} işlem, {d} borçlu",
        login: "Giriş yap",
        logout: "Çıkış yap",
        signup: "Hesap oluştur",
        authEmail: "Gmail adresi",
        authPassword: "Şifre",
        forgotPassword: "Şifremi unuttum",
        continueGoogle: "Google ile devam et",
        orDivider: "veya",
        authTitle: "FinanceTracker'a hoş geldiniz",
        authSub: "Verilerinizi görmek için giriş yapın. Verileriniz gizlidir ve bilgisayarınızla telefonunuz arasında eşitlenir.",
        signupTitle: "Hesabınızı oluşturun",
        noAccount: "Hesabınız yok mu?",
        haveAccount: "Zaten hesabınız var mı?",
        passwordHint: "En az 6 karakter. FinanceTracker için yeni bir şifre seçin (Gmail şifreniz değil).",
        verifyTitle: "E-postanızı onaylayın",
        verifyText: "{email} adresine bir onay bağlantısı gönderdik. Bağlantıyı açın (Spam klasörüne de bakın), sonra aşağıdaki düğmeye dokunun.",
        verifyDone: "Onayladım",
        verifyResend: "Bağlantıyı tekrar gönder",
        verifySent: "Bağlantı gönderildi. Gelen kutunuzu ve Spam klasörünü kontrol edin.",
        verifyStill: "Henüz onaylanmadı. Önce e-postadaki bağlantıyı açın.",
        resetSent: "Şifre sıfırlama bağlantısı {email} adresine gönderildi.",
        enterEmailFirst: "Önce e-posta adresinizi yazın.",
        roleCeo: "CEO",
        roleUser: "Kişisel hesap",
        signedInAs: "Giriş yapan",
        syncSynced: "Tüm değişiklikler eşitlendi",
        syncSyncing: "Eşitleniyor…",
        syncOffline: "Çevrimdışı. Değişiklikler internet gelince eşitlenecek.",
        syncError: "Eşitleme sorunu. Verileriniz bu cihazda kayıtlı.",
        loadingAccount: "Hesabınız açılıyor…",
        welcomeUser: "Hoş geldiniz, {name}",
        loggedOut: "Çıkış yaptınız.",
        privateNote: "Verilerinizi yalnızca siz görebilirsiniz.",
        loginName: "E-posta veya kullanıcı adı",
        sync_off: "Eşitleme kapalı",
        sync_syncing: "Eşitleniyor…",
        sync_synced: "Eşitlendi",
        sync_offline: "Çevrimdışı – sonra eşitlenecek",
        sync_error: "Eşitleme sorunu",
        syncAuthProblem: "GitHub erişim anahtarı geçersiz veya süresi dolmuş",
        bundleLoaded: "Verileriniz yüklendi: {p} kişi, {d} borçlu.",
        authSubLocal: "Verilerinizi görmek için giriş yapın.",
        errLocked: "Çok fazla yanlış şifre. Bu cihazda giriş {time} saatine kadar (yaklaşık {n} dk) engellendi.",
        attemptsLeft: "Kalan deneme: {n}.",
        errLogin: "E-posta veya şifre yanlış.",
        errEmailInUse: "Bu e-postayla zaten bir hesap var. Giriş yapın.",
        errWeakPassword: "Şifre en az 6 karakter olmalı.",
        errBadEmail: "Geçerli bir e-posta adresi girin.",
        errNetwork: "İnternet bağlantısı yok. Bağlanıp tekrar deneyin.",
        errTooMany: "Çok fazla deneme. Birkaç dakika bekleyin.",
        errDomain: "Bu site adresine Firebase'de henüz izin verilmedi (Authorized domains).",
        errProvider: "Bu giriş yöntemi Firebase'de henüz açık değil.",
        errPopup: "Google penceresi engellendi veya kapatıldı. Tekrar deneyin.",
        errPermission: "Erişim reddedildi.",
        errGeneric: "Bir şeyler ters gitti. Tekrar deneyin.",
        downloadApp: "Uygulamayı indir",
        downloadAppShort: "Uygulama",
        installBannerTitle: "FinanceTracker'ı uygulama olarak edinin",
        installBannerText: "Telefonunuza veya bilgisayarınıza yükleyin: kendi simgesi, anında açılır, internetsiz çalışır.",
        installWhy1: "İnternetsiz çalışır",
        installWhy2: "Normal bir uygulama gibi kendi simgesinden açılır",
        installWhy3: "Verileriniz cihazınızda kalır",
        howToInstall: "Nasıl yüklenir",
        iosStep1: "Safari'de Paylaş düğmesine (□↑) dokunun.",
        iosStep2: "Aşağı kaydırın ve “Ana Ekrana Ekle”ye dokunun.",
        iosStep3: "“Ekle”ye dokunun. Uygulama simgesi ana ekranınızda görünür.",
        iosSafariNote: "iPhone'da yüklemek için bu sayfayı Safari'de açın.",
        androidStep1: "Chrome'un sağ üst köşesindeki ⋮ menüsüne dokunun.",
        androidStep2: "“Uygulamayı yükle”ye (veya “Ana ekrana ekle”ye) dokunun.",
        androidStep3: "“Yükle” ile onaylayın. Uygulama diğer uygulamalarınızın arasında görünür.",
        desktopStep1: "Adres çubuğunun sağ ucundaki yükleme simgesine (⊕) tıklayın. Edge'de ⋯ menüsü → Uygulamalar → “Bu siteyi uygulama olarak yükle” yolunu da kullanabilirsiniz.",
        desktopStep2: "“Yükle”ye tıklayın.",
        desktopStep3: "Yüklenecek bir şey yok mu? Büyük olasılıkla zaten yüklü: FinanceTracker'ı Başlat menüsünden veya masaüstünden açın.",
        installFileTitle: "Bu, bilgisayarınızdaki kopya",
        installFileText: "FinanceTracker'ı bu bilgisayarda dosya olarak açtınız. Tarayıcılar uygulamaları yalnızca bir web sitesinden yükleyebilir; web sitesini açıp oradan yükleyin. Aynı hesapla giriş yapın: aynı veriler oradadır (eşitlenir).",
        openWebsite: "Web sitesini aç",
        gotIt: "Anladım",
        later: "Şimdi değil",
        storageError: 'Kaydedilemedi! Tarayıcı depolama alanı dolu veya engelli. Lütfen hemen bir yedek indirin.'
    }
};

/* =========================================================================
   State
   ========================================================================= */
const state = {
    people: [],
    debtors: [],
    deleted: {},   // id -> time it was deleted, so combining backups never brings it back
    lang: 'en',
    theme: 'dark',
    route: { view: 'dashboard', id: null },
    pendingDrill: null,
    ui: {
        peopleQuery: '',
        debtorQuery: '',
        debtorFilter: 'all',
        personTab: 'transactions',
        txType: 'all',
        txPeriod: 'all',
        txQuery: '',
        reportPeriod: 'month',
        debtorTab: 'ledger',
        debtorReportPeriod: 'month',
        reportsScope: 'finance',
        reportsPeriod: 'month',
        reportsTarget: 'all'
    }
};

/* =========================================================================
   Helpers
   ========================================================================= */
const $ = (sel, root = document) => root.querySelector(sel);

function uid() {
    return 'id_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function esc(value) {
    return String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function num(value) {
    const n = parseFloat(value);
    return Number.isFinite(n) ? n : 0;
}

function sum(list, fn) {
    return list.reduce((s, x) => s + fn(x), 0);
}

function t(key, params) {
    const dict = I18N[state.lang] || I18N.en;
    let s = (params && params.n === 1 && dict[key + 'One']) || dict[key] || I18N.en[key] || key;
    if (params) s = s.replace(/\{(\w+)\}/g, (m, k) => (params[k] !== undefined ? params[k] : m));
    return s;
}

function fmtNum(n) {
    return new Intl.NumberFormat(NUM_LOCALE[state.lang] || 'en-US', { maximumFractionDigits: 2 }).format(n || 0);
}

function money(n) {
    return `${fmtNum(n)} ${t('cur')}`;
}

function signed(n) {
    if (Math.abs(n) < 0.005) return money(0);
    return (n > 0 ? '+' : '−') + money(Math.abs(n));
}

function pad(n) {
    return String(n).padStart(2, '0');
}

function todayISO() {
    const d = new Date();
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function dateParts(s) {
    const m = /^(\d{4})-(\d{2})(?:-(\d{2}))?/.exec(s || '');
    return m ? { y: +m[1], m: +m[2], d: m[3] ? +m[3] : null } : null;
}

function hasDay(s) {
    const p = dateParts(s);
    return !!(p && p.d);
}

function fmtDate(s) {
    const p = dateParts(s);
    if (!p || !p.d) return t('noDate');
    return `${p.d} ${CAL[state.lang].short[p.m - 1]} ${p.y}`;
}

function fmtDayLong(s) {
    const p = dateParts(s);
    if (!p || !p.d) return t('noDate');
    const wd = CAL[state.lang].days[new Date(p.y, p.m - 1, p.d).getDay()];
    const label = s.slice(0, 10) === todayISO() ? t('today') : wd;
    return `${label}, ${fmtDate(s)}`;
}

function fmtMonth(key) {
    const p = dateParts(key);
    return p ? `${CAL[state.lang].months[p.m - 1]} ${p.y}` : t('noDate');
}

function fmtPeriod(key, period) {
    if (!key) return t('noDate');
    if (period === 'day') return fmtDayLong(key);
    if (period === 'month') return fmtMonth(key);
    return key;
}

function periodKey(date, period) {
    if (!hasDay(date)) return '';
    if (period === 'day') return date.slice(0, 10);
    if (period === 'month') return date.slice(0, 7);
    return date.slice(0, 4);
}

const byDateDesc = (a, b) => (b.date || '').localeCompare(a.date || '');
const byKeyDesc = (a, b) => (!a.key ? 1 : !b.key ? -1 : b.key.localeCompare(a.key));

function lastMonths(n) {
    const now = new Date();
    const out = [];
    for (let i = n - 1; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        out.push(`${d.getFullYear()}-${pad(d.getMonth() + 1)}`);
    }
    return out;
}

function hue(str) {
    let h = 0;
    for (const ch of String(str)) h = (h * 31 + ch.codePointAt(0)) % 360;
    return h;
}

function initials(name) {
    const parts = String(name || '?').trim().split(/\s+/).filter(Boolean);
    const chars = parts.length > 1 ? [parts[0], parts[1]] : [parts[0] || '?'];
    return chars.map(p => [...p][0]).join('').toUpperCase();
}

/* =========================================================================
   Storage, migration and backups
   ========================================================================= */
const store = {
    get(key) {
        try { return localStorage.getItem(key); } catch (e) { return null; }
    },
    set(key, value) {
        try { localStorage.setItem(key, value); return true; } catch (e) { console.error(e); return false; }
    }
};

function normalizeItem(item, isExpense) {
    const out = item && typeof item === 'object' ? item : {};
    if (!out.id) out.id = uid();
    out.name = String(out.name ?? '');
    out.price = num(out.price);
    out.date = typeof out.date === 'string' ? out.date : '';
    if (isExpense && out.status !== 'planned') out.status = 'spent';
    return out;
}

function normalizePerson(p) {
    if (!p.id) p.id = uid();
    p.name = String(p.name ?? '');
    p.incomes = Array.isArray(p.incomes) ? p.incomes.map(x => normalizeItem(x, false)) : [];
    p.expenses = Array.isArray(p.expenses) ? p.expenses.map(x => normalizeItem(x, true)) : [];
    // Debts recorded by the previous version stay untouched in the saved data
    if (!Array.isArray(p.debts)) p.debts = [];
    return p;
}

function normalizeEntry(e) {
    const out = e && typeof e === 'object' ? e : {};
    if (!out.id) out.id = uid();
    out.amount = num(out.amount);
    out.date = typeof out.date === 'string' ? out.date : '';
    out.note = String(out.note ?? '');
    return out;
}

function normalizeDebtor(d) {
    if (!d.id) d.id = uid();
    d.name = String(d.name ?? '');
    d.phone = String(d.phone ?? '');
    d.note = String(d.note ?? '');
    d.planned = num(d.planned);
    d.loans = Array.isArray(d.loans) ? d.loans.map(normalizeEntry) : [];
    d.payments = Array.isArray(d.payments) ? d.payments.map(normalizeEntry) : [];
    return d;
}

function readJSON(key) {
    const raw = store.get(key);
    if (raw === null) return { raw, value: null };
    try {
        return { raw, value: JSON.parse(raw) };
    } catch (e) {
        return { raw, value: undefined };
    }
}

function loadPrefs() {
    const lang = store.get(KEYS.lang);
    if (lang && I18N[lang]) state.lang = lang;
    const theme = store.get(KEYS.theme);
    if (theme === 'light' || theme === 'dark') state.theme = theme;
}

function clearData() {
    state.people = [];
    state.debtors = [];
    state.deleted = {};
}

function loadData() {
    // People: the previous version's key
    const people = readJSON(dk('people'));
    if (people.raw !== null && !store.get(dk('original'))) {
        // One-time untouched copy of the data exactly as the old version left it
        store.set(dk('original'), people.raw);
    }
    if (Array.isArray(people.value)) {
        state.people = people.value.filter(p => p && typeof p === 'object').map(normalizePerson);
    } else {
        if (people.raw !== null) {
            // Unreadable data is set aside instead of being thrown away
            store.set('finance_app_data_unreadable_' + Date.now(), people.raw);
        }
        state.people = keySuffix ? [] : JSON.parse(JSON.stringify(initialData)).map(normalizePerson);
    }

    const debtors = readJSON(dk('debtors'));
    if (Array.isArray(debtors.value)) {
        state.debtors = debtors.value.filter(d => d && typeof d === 'object').map(normalizeDebtor);
    } else {
        if (debtors.raw !== null) store.set('finance_app_debtors_unreadable_' + Date.now(), debtors.raw);
        state.debtors = [];
    }

    const deleted = readJSON(dk('deleted')).value;
    state.deleted = deleted && typeof deleted === 'object' && !Array.isArray(deleted) ? deleted : {};

    migrateLegacyDebts();

    persist(true);
    snapshot('daily');
}

// The previous version kept debts inside each person. They are copied into the
// separate Debts section once; the originals remain in the person's saved data.
function migrateLegacyDebts() {
    if (store.get(dk('migrated'))) return;
    state.people.forEach(p => {
        p.debts.forEach(d => {
            if (!d || state.debtors.some(x => x.legacyDebtId === d.id)) return;
            state.debtors.push(normalizeDebtor({
                id: uid(),
                name: d.name || p.name,
                note: p.name,
                planned: num(d.planned),
                legacyDebtId: d.id,
                legacyPersonId: p.id,
                loans: [{ id: uid(), amount: num(d.amount), date: d.date || '', note: '' }],
                payments: (Array.isArray(d.payments) ? d.payments : []).map(x => ({ id: uid(), amount: num(x.amount), date: x.date || '', note: '' }))
            }));
        });
    });
    if (store.set(dk('debtors'), JSON.stringify(state.debtors))) store.set(dk('migrated'), '1');
}

function persist(silent) {
    const ok = store.set(dk('people'), JSON.stringify(state.people)) &&
        store.set(dk('debtors'), JSON.stringify(state.debtors)) &&
        store.set(dk('deleted'), JSON.stringify(state.deleted));
    if (!ok) toast(t('storageError'), 'error');
    else if (!silent) flashSaved();
    if (typeof Cloud !== 'undefined' && Cloud.enabled) schedulePush();
    if (typeof syncSoon === 'function') syncSoon();
    return ok;
}

function loadBackups() {
    const { value } = readJSON(dk('backups'));
    return Array.isArray(value) ? value : [];
}

function snapshot(reason) {
    let list = loadBackups();
    const day = todayISO();
    if (reason === 'daily' && list.some(b => b.reason === 'daily' && b.day === day)) return;
    list.unshift({
        at: new Date().toISOString(),
        day,
        reason,
        people: JSON.parse(JSON.stringify(state.people)),
        debtors: JSON.parse(JSON.stringify(state.debtors))
    });
    list = list.slice(0, MAX_BACKUPS);
    // If storage is tight, drop the oldest snapshots rather than fail
    while (list.length && !store.set(dk('backups'), JSON.stringify(list))) {
        if (list.length === 1) break;
        list.pop();
    }
}

function applyData(people, debtors, deleted) {
    state.people = people.filter(p => p && typeof p === 'object').map(normalizePerson);
    state.debtors = debtors.filter(d => d && typeof d === 'object').map(normalizeDebtor);
    state.deleted = deleted && typeof deleted === 'object' ? { ...deleted } : {};
    // Anything present in the restored data must not stay marked as deleted
    const at = now();
    const revive = x => { if (state.deleted[x.id]) { delete state.deleted[x.id]; x.updatedAt = at; } };
    state.people.forEach(p => { revive(p); p.incomes.forEach(revive); p.expenses.forEach(revive); });
    state.debtors.forEach(d => { revive(d); d.loans.forEach(revive); d.payments.forEach(revive); });
    persist();
}

function now() {
    return new Date().toISOString();
}

function markDeleted(...ids) {
    const at = now();
    ids.forEach(id => { state.deleted[id] = at; });
}

function allIds() {
    return [
        ...state.people.flatMap(p => [p.id, ...p.incomes.map(x => x.id), ...p.expenses.map(x => x.id)]),
        ...state.debtors.flatMap(d => [d.id, ...d.loans.map(x => x.id), ...d.payments.map(x => x.id)])
    ];
}

function recordCounts(people, debtors) {
    return {
        p: people.length,
        t: sum(people, x => (x.incomes || []).length + (x.expenses || []).length),
        d: debtors.length
    };
}

// The record edited most recently wins; on a tie the one already on this device stays
const isNewer = (candidate, current) => (candidate.updatedAt || '') > (current.updatedAt || '');

// Copy a merged result into the record that is already on this device, so
// anything holding that record (for example a form that is open) keeps
// pointing at the live record and its Save is never lost.
function adopt(cur, next) {
    if (cur === next) return cur;
    Object.keys(cur).forEach(k => { if (!(k in next)) delete cur[k]; });
    return Object.assign(cur, next);
}

function mergeById(local, incoming, mergeOne) {
    const map = new Map(local.map(x => [x.id, x]));
    incoming.forEach(x => {
        const cur = map.get(x.id);
        if (!cur) map.set(x.id, x);
        else map.set(x.id, adopt(cur, mergeOne ? mergeOne(cur, x) : (isNewer(x, cur) ? x : cur)));
    });
    return [...map.values()];
}

function mergePerson(a, b) {
    const base = { ...(isNewer(b, a) ? b : a) };
    // An item may have moved between incomes and expenses on one device, so match across both lists
    const items = new Map();
    const tagged = p => [...p.incomes.map(x => ({ x, list: 'incomes' })), ...p.expenses.map(x => ({ x, list: 'expenses' }))];
    [...tagged(a), ...tagged(b)].forEach(e => {
        const cur = items.get(e.x.id);
        if (!cur) items.set(e.x.id, e);
        else if (isNewer(e.x, cur.x)) items.set(e.x.id, { x: adopt(cur.x, e.x), list: e.list });
    });
    const merged = [...items.values()];
    base.incomes = merged.filter(e => e.list === 'incomes').map(e => e.x);
    base.expenses = merged.filter(e => e.list === 'expenses').map(e => e.x);
    base.debts = mergeById(a.debts, b.debts);
    return base;
}

function mergeDebtor(a, b) {
    const base = { ...(isNewer(b, a) ? b : a) };
    base.loans = mergeById(a.loans, b.loans);
    base.payments = mergeById(a.payments, b.payments);
    return base;
}

// Combine a backup into the data on this device without losing anything on either side
function mergeData(people, debtors, deleted, silent) {
    const incomingPeople = people.filter(p => p && typeof p === 'object').map(normalizePerson);
    const incomingDebtors = debtors.filter(d => d && typeof d === 'object').map(normalizeDebtor);
    const gone = { ...(deleted && typeof deleted === 'object' ? deleted : {}), ...state.deleted };
    const alive = x => !gone[x.id] || (x.updatedAt || '') > gone[x.id];

    state.people = mergeById(state.people, incomingPeople, mergePerson).filter(alive).map(p => {
        p.incomes = p.incomes.filter(alive);
        p.expenses = p.expenses.filter(alive);
        return p;
    });
    state.debtors = mergeById(state.debtors, incomingDebtors, mergeDebtor).filter(alive).map(d => {
        d.loans = d.loans.filter(alive);
        d.payments = d.payments.filter(alive);
        return d;
    });
    state.deleted = gone;
    persist(silent);
}

/* =========================================================================
   Domain calculations
   ========================================================================= */
function findPerson(id) {
    return state.people.find(p => p.id === id);
}

function findDebtor(id) {
    return state.debtors.find(d => d.id === id);
}

function personTx(p) {
    return [
        ...p.incomes.map(x => ({ ...x, type: 'income', pid: p.id, who: p.name })),
        ...p.expenses.map(x => ({ ...x, type: 'expense', pid: p.id, who: p.name }))
    ];
}

function txTotals(txs) {
    let income = 0, spent = 0, planned = 0;
    txs.forEach(x => {
        if (x.type === 'income') income += x.price;
        else if (x.status === 'planned') planned += x.price;
        else spent += x.price;
    });
    return { income, spent, planned, expense: spent + planned, net: income - spent - planned, count: txs.length };
}

function debtorStats(d) {
    const lent = sum(d.loans, x => x.amount);
    const repaid = sum(d.payments, x => x.amount);
    const remaining = Math.max(0, lent - repaid);
    const paid = lent > 0 && remaining < 0.005;
    const datedPayments = d.payments.map(x => x.date).filter(hasDay).sort();
    const lastPayment = d.payments.length ? (datedPayments[datedPayments.length - 1] || '') : null;
    return { lent, repaid, remaining, paid, pct: lent > 0 ? Math.min(100, (repaid / lent) * 100) : 0, lastPayment };
}

function debtorEntries(d) {
    return [
        ...d.loans.map(x => ({ ...x, kind: 'debt', did: d.id, who: d.name })),
        ...d.payments.map(x => ({ ...x, kind: 'payment', did: d.id, who: d.name }))
    ];
}

// Chronological history with the running balance after each record, newest first
function debtorLedger(d) {
    const rows = debtorEntries(d).sort((a, b) =>
        (a.date || '').localeCompare(b.date || '') || (a.kind === b.kind ? 0 : a.kind === 'debt' ? -1 : 1));
    let balance = 0;
    rows.forEach(r => {
        balance += r.kind === 'debt' ? r.amount : -r.amount;
        r.balance = balance;
    });
    return rows.reverse();
}

function financeReport(txs, period) {
    const map = new Map();
    txs.forEach(x => {
        const key = periodKey(x.date, period);
        let r = map.get(key);
        if (!r) map.set(key, r = { key, income: 0, spent: 0, planned: 0, count: 0 });
        r.count++;
        if (x.type === 'income') r.income += x.price;
        else if (x.status === 'planned') r.planned += x.price;
        else r.spent += x.price;
    });
    return [...map.values()].sort(byKeyDesc);
}

function debtReport(entries, period) {
    const map = new Map();
    entries.forEach(x => {
        const key = periodKey(x.date, period);
        let r = map.get(key);
        if (!r) map.set(key, r = { key, lent: 0, repaid: 0, count: 0 });
        r.count++;
        if (x.kind === 'debt') r.lent += x.amount;
        else r.repaid += x.amount;
    });
    return [...map.values()].sort(byKeyDesc);
}

/* =========================================================================
   UI building blocks
   ========================================================================= */
function icon(name) {
    return `<i class="${name.startsWith('fa-brands') ? '' : 'fa-solid '}${name}"></i>`;
}

function avatar(name, size = '') {
    return `<span class="avatar ${size}" style="--h:${hue(name)}">${esc(initials(name))}</span>`;
}

function kpi({ label, value, ic, tone, sub }) {
    return `<div class="kpi tone-${tone}">
        <div class="kpi-icon">${icon(ic)}</div>
        <div class="kpi-body">
            <span class="kpi-label">${label}</span>
            <strong class="kpi-value">${value}</strong>
            ${sub ? `<span class="kpi-sub">${sub}</span>` : ''}
        </div>
    </div>`;
}

function pageHead(title, sub, actions = '') {
    return `<div class="page-head">
        <div><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div>
        ${actions ? `<div class="page-actions">${actions}</div>` : ''}
    </div>`;
}

function backLink(to) {
    return `<button class="back-link" data-action="nav" data-to="${to}">${icon('fa-arrow-left')}${t('back')}</button>`;
}

function seg(name, value, options, cls = '') {
    return `<div class="seg ${cls}">${options.map(o => `
        <button type="button" class="seg-btn ${o.value === value ? 'on' : ''} ${o.tone ? 't-' + o.tone : ''}" data-action="seg" data-name="${name}" data-value="${o.value}">
            ${o.ic ? icon(o.ic) : ''}<span>${o.label}</span>
        </button>`).join('')}</div>`;
}

function tabs(name, value, options) {
    return `<div class="tabs">${options.map(o => `
        <button type="button" class="tab ${o.value === value ? 'on' : ''}" data-action="seg" data-name="${name}" data-value="${o.value}">
            ${icon(o.ic)}${o.label}
        </button>`).join('')}</div>`;
}

function periodOptions() {
    return [
        { value: 'day', label: t('daily'), ic: 'fa-calendar-day' },
        { value: 'month', label: t('monthly'), ic: 'fa-calendar-days' },
        { value: 'year', label: t('yearly'), ic: 'fa-calendar' }
    ];
}

function emptyState(ic, title, hint, action = '') {
    return `<div class="empty">
        <div class="empty-icon">${icon(ic)}</div>
        <h3>${title}</h3>
        ${hint ? `<p>${hint}</p>` : ''}
        ${action}
    </div>`;
}

function searchBox(name, placeholder) {
    return `<label class="search grow">${icon('fa-magnifying-glass')}
        <input class="input" type="search" data-input="${name}" value="${esc(state.ui[name])}" placeholder="${placeholder}" autocomplete="off">
    </label>`;
}

function statusBadge(s) {
    return s.paid
        ? `<span class="badge tone-income">${icon('fa-circle-check')}${t('paidOff')}</span>`
        : `<span class="badge tone-info">${icon('fa-clock')}${t('active')}</span>`;
}

function ratioBar(a, b) {
    const total = a + b;
    if (total <= 0) return '';
    return `<div class="ratio"><span class="ra" style="width:${(a / total * 100).toFixed(1)}%"></span><span class="rb" style="width:${(b / total * 100).toFixed(1)}%"></span></div>`;
}

function niceMax(v) {
    const p = Math.pow(10, Math.floor(Math.log10(v)));
    const n = v / p;
    return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
}

function barChart(series) {
    const max = Math.max(0, ...series.flatMap(s => [s.a, s.b]));
    if (max <= 0) return `<div class="chart-empty">${icon('fa-chart-column')}<span>${t('noActivity')}</span></div>`;
    const W = 720, H = 250, top = 14, bottom = 30, left = 48, right = 6;
    const ih = H - top - bottom, iw = W - left - right;
    const scale = niceMax(max);
    const slot = iw / series.length;
    const bw = Math.min(16, slot * 0.3);
    const y = v => top + ih - (v / scale) * ih;
    const compact = new Intl.NumberFormat(NUM_LOCALE[state.lang], { notation: 'compact', maximumFractionDigits: 1 });
    let svg = '';
    for (let i = 0; i <= 4; i++) {
        const v = (scale * i) / 4;
        svg += `<line class="grid" x1="${left}" x2="${W - right}" y1="${y(v)}" y2="${y(v)}"/>
            <text class="axis" x="${left - 8}" y="${y(v) + 4}" text-anchor="end">${compact.format(v)}</text>`;
    }
    series.forEach((s, i) => {
        const x0 = left + slot * i;
        const cx = x0 + slot / 2;
        svg += `<g>
            <title>${esc(s.full)}&#10;${esc(t('income'))}: ${esc(money(s.a))}&#10;${esc(t('expenses'))}: ${esc(money(s.b))}</title>
            <rect class="hit" x="${x0}" y="${top}" width="${slot}" height="${ih}" rx="6"/>
            ${s.a > 0 ? `<rect class="bar-a" x="${cx - bw - 2}" y="${y(s.a)}" width="${bw}" height="${(s.a / scale) * ih}" rx="3"/>` : ''}
            ${s.b > 0 ? `<rect class="bar-b" x="${cx + 2}" y="${y(s.b)}" width="${bw}" height="${(s.b / scale) * ih}" rx="3"/>` : ''}
            <text class="axis" x="${cx}" y="${H - 10}" text-anchor="middle">${esc(s.label)}</text>
        </g>`;
    });
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(t('chartTitle'))}">${svg}</svg>
        <div class="legend"><span><i class="la"></i>${t('income')}</span><span><i class="lb"></i>${t('expenses')}</span></div>`;
}

function monthlySeries(txs) {
    const rows = new Map(financeReport(txs, 'month').map(r => [r.key, r]));
    return lastMonths(12).map(k => {
        const r = rows.get(k);
        const p = dateParts(k);
        return {
            label: CAL[state.lang].short[p.m - 1],
            full: fmtMonth(k),
            a: r ? r.income : 0,
            b: r ? r.spent + r.planned : 0
        };
    });
}

function rankList(items, tone) {
    const map = new Map();
    items.forEach(x => {
        const name = (x.name || '—').trim() || '—';
        const key = name.toLowerCase();
        const r = map.get(key) || { name, total: 0, count: 0 };
        r.total += x.price;
        r.count++;
        map.set(key, r);
    });
    const rows = [...map.values()].sort((a, b) => b.total - a.total).slice(0, 6);
    const total = sum(items, x => x.price);
    if (!rows.length) return `<div class="muted-note">${t('noActivity')}</div>`;
    return `<div class="rank">${rows.map(r => {
        const pct = total ? (r.total / total) * 100 : 0;
        return `<div>
            <div class="rank-top"><span class="rank-name">${esc(r.name)}</span><span class="rank-val">${money(r.total)}</span></div>
            <div class="progress tone-${tone}"><span style="width:${pct.toFixed(1)}%"></span></div>
            <div class="rank-meta">${pct.toFixed(0)}% · ${t('transactionsCount', { n: r.count })}</div>
        </div>`;
    }).join('')}</div>`;
}

/* =========================================================================
   Shell: sidebar, top bar, bottom navigation
   ========================================================================= */
const NAV = [
    { view: 'dashboard', ic: 'fa-house', label: 'navDashboard' },
    { view: 'people', ic: 'fa-users', label: 'navPeople', count: () => state.people.length },
    { view: 'debts', ic: 'fa-hand-holding-dollar', label: 'navDebts', count: () => state.debtors.filter(d => !debtorStats(d).paid).length },
    { view: 'reports', ic: 'fa-chart-column', label: 'navReports' },
    { view: 'settings', ic: 'fa-gear', label: 'navSettings' }
];

function sidebarHTML() {
    const view = state.route.view;
    return `<div class="brand">
            <div class="brand-mark">${icon('fa-wallet')}</div>
            <div><div class="brand-name">${t('appName')}</div><div class="brand-sub">${t('appTagline')}</div></div>
        </div>
        <nav class="nav">${NAV.map(n => `
            <a href="#/${n.view}" class="nav-link ${view === n.view ? 'active' : ''}">
                ${icon(n.ic)}<span>${t(n.label)}</span>
                ${n.count ? `<span class="nav-count">${n.count()}</span>` : ''}
            </a>`).join('')}
        </nav>
        <div class="sidebar-foot">
            <div class="save-card"><span class="dot"></span><span>${t('autoSaved')}</span></div>
        </div>`;
}

function topbarHTML() {
    const lang = LANGS.find(l => l.code === state.lang);
    return `<div class="topbar-brand"><div class="brand-mark">${icon('fa-wallet')}</div><span>${t('appName')}</span></div>
        <div class="topbar-right">
            ${isInstalled() ? '' : `<button class="btn btn-primary btn-sm install-btn" data-action="openInstall">${icon('fa-download')}<span class="long">${t('downloadApp')}</span><span class="short">${t('downloadAppShort')}</span></button>`}
            <span class="save-chip" id="saveChip" title="${esc(t('autoSaved'))}"><span class="dot"></span><span class="label">${t('savedNow')}</span></span>
            ${typeof syncChipHTML === 'function' ? syncChipHTML() : ''}
            ${accountHTML()}
            <div class="lang-wrap">
                <button class="lang-btn" data-action="toggleLangMenu" aria-haspopup="true">
                    ${icon('fa-globe')}<span class="lang-name">${lang.name}</span><span class="lang-code">${lang.short}</span>${icon('fa-chevron-down')}
                </button>
                <div class="menu" id="langMenu" hidden>
                    ${LANGS.map(l => `<button class="menu-item" data-action="setLang" data-lang="${l.code}">
                        <span class="lang-code">${l.short}</span><span>${l.name}</span>${l.code === state.lang ? icon('fa-check') : ''}
                    </button>`).join('')}
                </div>
            </div>
            <button class="icon-btn bordered" data-action="toggleTheme" title="${esc(t('themeToggle'))}" aria-label="${esc(t('themeToggle'))}">
                ${icon(state.theme === 'dark' ? 'fa-sun' : 'fa-moon')}
            </button>
        </div>`;
}

function bottomNavHTML() {
    return NAV.map(n => `<a href="#/${n.view}" class="${state.route.view === n.view ? 'active' : ''}">${icon(n.ic)}<span>${t(n.label)}</span></a>`).join('');
}

/* =========================================================================
   View: Dashboard
   ========================================================================= */
function viewDashboard() {
    const allTx = state.people.flatMap(personTx);
    const tot = txTotals(allTx);
    const ds = state.debtors.map(d => ({ d, s: debtorStats(d) }));
    const outstanding = sum(ds, x => x.s.remaining);
    const repaid = sum(ds, x => x.s.repaid);

    const head = pageHead(t('dashTitle'), t('dashSub'), `
        <button class="btn btn-ghost" data-action="addDebtor">${icon('fa-hand-holding-dollar')}${t('addDebtor')}</button>
        <button class="btn btn-primary" data-action="addPerson">${icon('fa-user-plus')}${t('addPerson')}</button>`);

    const kpis = `<div class="kpis">
        ${kpi({ label: t('totalIncome'), value: money(tot.income), ic: 'fa-arrow-trend-up', tone: 'income' })}
        ${kpi({ label: t('totalExpenses'), value: money(tot.expense), ic: 'fa-arrow-trend-down', tone: 'expense', sub: `${t('spent')}: ${money(tot.spent)} · ${t('planned')}: ${money(tot.planned)}` })}
        ${kpi({ label: t('balance'), value: money(tot.net), ic: 'fa-scale-balanced', tone: tot.net >= 0 ? 'accent' : 'expense' })}
        ${kpi({ label: t('outstandingDebt'), value: money(outstanding), ic: 'fa-hand-holding-dollar', tone: 'planned', sub: `${t('totalRepaid')}: ${money(repaid)}` })}
    </div>`;

    const recent = [
        ...allTx.map(x => ({
            date: x.date, title: x.name, meta: x.who, amount: x.price, link: `people/${x.pid}`,
            kind: x.type === 'income' ? 'income' : (x.status === 'planned' ? 'planned' : 'expense')
        })),
        ...state.debtors.flatMap(d => debtorEntries(d).map(e => ({
            date: e.date, title: e.kind === 'debt' ? t('debtEntry') : t('repayment'), meta: d.name,
            amount: e.amount, link: `debts/${d.id}`, kind: e.kind
        })))
    ].sort(byDateDesc).slice(0, 8);

    const KIND = {
        income: { ic: 'fa-arrow-down', tone: 'income', sign: '+' },
        expense: { ic: 'fa-arrow-up', tone: 'expense', sign: '−' },
        planned: { ic: 'fa-clock', tone: 'planned', sign: '−' },
        debt: { ic: 'fa-hand-holding-dollar', tone: 'accent', sign: '' },
        payment: { ic: 'fa-rotate-left', tone: 'income', sign: '+' }
    };

    const recentHTML = recent.length ? `<div class="list">${recent.map(r => {
        const k = KIND[r.kind];
        return `<div class="list-row" role="button" tabindex="0" data-action="nav" data-to="${esc(r.link)}">
            <span class="tx-icon tone-${k.tone}">${icon(k.ic)}</span>
            <div class="grow"><div class="name">${esc(r.title)}</div><div class="meta">${esc(r.meta)} · ${fmtDate(r.date)}</div></div>
            <div class="val c-${k.tone === 'accent' ? 'accent' : k.tone}">${k.sign}${money(r.amount)}</div>
        </div>`;
    }).join('')}</div>` : `<div class="muted-note">${t('noActivity')}</div>`;

    const peopleHTML = state.people.length ? `<div class="list">${state.people.map(p => {
        const s = txTotals(personTx(p));
        return `<div class="list-row" role="button" tabindex="0" data-action="nav" data-to="people/${esc(p.id)}">
            ${avatar(p.name, 'sm')}
            <div class="grow"><div class="name">${esc(p.name)}</div><div class="meta">${t('transactionsCount', { n: s.count })}</div></div>
            <div class="val ${s.net < 0 ? 'c-expense' : ''}">${money(s.net)}<small><span class="c-income">+${fmtNum(s.income)}</span> · <span class="c-expense">−${fmtNum(s.expense)}</span></small></div>
        </div>`;
    }).join('')}</div>` : `<div class="muted-note">${t('noPeople')}</div>`;

    const active = ds.filter(x => !x.s.paid && x.s.remaining > 0).sort((a, b) => b.s.remaining - a.s.remaining).slice(0, 5);
    const debtorsHTML = active.length ? `<div class="list">${active.map(({ d, s }) => `
        <div class="list-row" role="button" tabindex="0" data-action="nav" data-to="debts/${esc(d.id)}">
            ${avatar(d.name, 'sm')}
            <div class="grow"><div class="name">${esc(d.name)}</div>
                <div class="progress"><span style="width:${s.pct.toFixed(1)}%"></span></div></div>
            <div class="val c-expense">${money(s.remaining)}<small>${Math.round(s.pct)}%</small></div>
        </div>`).join('')}</div>` : `<div class="muted-note">${t('noDebtors')}</div>`;

    return installBannerHTML() + head + kpis + `
        <div class="grid-2">
            <div class="card"><div class="card-head"><h2>${icon('fa-chart-column')}${t('chartTitle')}</h2></div>
                <div class="card-body">${barChart(monthlySeries(allTx))}</div></div>
            <div class="card"><div class="card-head"><h2>${icon('fa-bolt')}${t('recentActivity')}</h2></div>
                <div class="card-body">${recentHTML}</div></div>
        </div>
        <div class="grid-2 even">
            <div class="card"><div class="card-head"><h2>${icon('fa-users')}${t('peopleOverview')}</h2>
                <button class="link-btn" data-action="nav" data-to="people">${t('viewAll')}</button></div>
                <div class="card-body">${peopleHTML}</div></div>
            <div class="card"><div class="card-head"><h2>${icon('fa-hand-holding-dollar')}${t('topDebtors')}</h2>
                <button class="link-btn" data-action="nav" data-to="debts">${t('viewAll')}</button></div>
                <div class="card-body">${debtorsHTML}</div></div>
        </div>`;
}

/* =========================================================================
   View: People
   ========================================================================= */
function viewPeople() {
    const addBtn = `<button class="btn btn-primary" data-action="addPerson">${icon('fa-user-plus')}${t('addPerson')}</button>`;
    const head = pageHead(t('peopleTitle'), t('peopleSub'), addBtn);
    if (!state.people.length) return head + emptyState('fa-users', t('noPeople'), t('noPeopleHint'), addBtn);
    return head + `<div class="toolbar">${searchBox('peopleQuery', t('searchPeople'))}</div>
        <div id="peopleGrid" class="card-grid">${peopleGridHTML()}</div>`;
}

function peopleGridHTML() {
    const q = state.ui.peopleQuery.trim().toLowerCase();
    const list = state.people.filter(p => p.name.toLowerCase().includes(q));
    if (!list.length) return `<div class="muted-note">${t('noResults')}</div>`;
    return list.map(p => {
        const s = txTotals(personTx(p));
        return `<div class="entity-card" role="button" tabindex="0" data-action="nav" data-to="people/${esc(p.id)}">
            <div class="entity-head">
                ${avatar(p.name)}
                <div class="entity-title"><strong>${esc(p.name)}</strong><span>${t('transactionsCount', { n: s.count })}</span></div>
                ${icon('fa-chevron-right')}
            </div>
            <div class="entity-stats">
                <div><span>${t('income')}</span><strong class="c-income">${money(s.income)}</strong></div>
                <div><span>${t('expenses')}</span><strong class="c-expense">${money(s.expense)}</strong></div>
                <div><span>${t('balance')}</span><strong class="${s.net < 0 ? 'c-expense' : ''}">${money(s.net)}</strong></div>
            </div>
            ${ratioBar(s.income, s.expense) || '<div class="ratio"></div>'}
        </div>`;
    }).join('');
}

function viewPerson(id) {
    const p = findPerson(id);
    if (!p) return backLink('people') + emptyState('fa-user-slash', t('notFound'), '');
    const u = state.ui;
    const txs = personTx(p);
    const s = txTotals(txs);
    const month = todayISO().slice(0, 7);
    const m = txTotals(txs.filter(x => (x.date || '').startsWith(month)));
    const first = txs.map(x => x.date).filter(hasDay).sort()[0];

    const hero = `<div class="hero">
        ${avatar(p.name, 'lg')}
        <div class="hero-text">
            <h1>${esc(p.name)}</h1>
            <div class="hero-meta">
                <span>${icon('fa-receipt')}${t('transactionsCount', { n: s.count })}</span>
                ${first ? `<span>${icon('fa-calendar')}${t('firstRecord', { d: fmtDate(first) })}</span>` : ''}
            </div>
        </div>
        <div class="hero-actions">
            <button class="btn btn-income" data-action="addTx" data-type="income">${icon('fa-plus')}${t('addIncome')}</button>
            <button class="btn btn-expense" data-action="addTx" data-type="expense">${icon('fa-minus')}${t('addExpense')}</button>
            <button class="icon-btn bordered" data-action="renamePerson" title="${esc(t('editPerson'))}">${icon('fa-pen')}</button>
            <button class="icon-btn bordered danger" data-action="deletePerson" title="${esc(t('deletePerson'))}">${icon('fa-trash-can')}</button>
        </div>
    </div>`;

    const kpis = `<div class="kpis">
        ${kpi({ label: t('totalIncome'), value: money(s.income), ic: 'fa-arrow-trend-up', tone: 'income' })}
        ${kpi({ label: t('totalExpenses'), value: money(s.expense), ic: 'fa-arrow-trend-down', tone: 'expense', sub: `${t('spent')}: ${money(s.spent)} · ${t('planned')}: ${money(s.planned)}` })}
        ${kpi({ label: t('balance'), value: money(s.net), ic: 'fa-scale-balanced', tone: s.net >= 0 ? 'accent' : 'expense' })}
        ${kpi({ label: `${t('thisMonth')} · ${fmtMonth(month)}`, value: signed(m.net), ic: 'fa-calendar-check', tone: 'info', sub: `+${money(m.income)} · −${money(m.expense)}` })}
    </div>`;

    const tabBar = tabs('personTab', u.personTab, [
        { value: 'transactions', label: t('tabTransactions'), ic: 'fa-list' },
        { value: 'reports', label: t('tabReports'), ic: 'fa-table' },
        { value: 'analytics', label: t('tabAnalytics'), ic: 'fa-chart-pie' }
    ]);

    let body;
    if (u.personTab === 'reports') {
        body = `<div class="toolbar">${seg('reportPeriod', u.reportPeriod, periodOptions())}
            <span class="table-hint">${icon('fa-circle-info')}${t('clickRowHint')}</span></div>
            ${financeTable(financeReport(txs, u.reportPeriod), u.reportPeriod, p.id)}`;
    } else if (u.personTab === 'analytics') {
        body = `<div class="card"><div class="card-head"><h2>${icon('fa-chart-column')}${t('chartTitle')}</h2></div>
                <div class="card-body">${barChart(monthlySeries(txs))}</div></div>
            <div class="grid-2 even">
                <div class="card"><div class="card-head"><h2>${icon('fa-arrow-trend-down')}${t('topExpenses')}</h2></div>
                    <div class="card-body">${rankList(p.expenses, 'expense')}</div></div>
                <div class="card"><div class="card-head"><h2>${icon('fa-arrow-trend-up')}${t('topIncome')}</h2></div>
                    <div class="card-body">${rankList(p.incomes, 'income')}</div></div>
            </div>`;
    } else {
        body = `<div class="toolbar">
                ${seg('txType', u.txType, [
                    { value: 'all', label: t('filterAll') },
                    { value: 'income', label: t('income'), tone: 'income' },
                    { value: 'expense', label: t('expenses'), tone: 'expense' }
                ])}
                ${periodSelect(txs)}
                ${searchBox('txQuery', t('searchTx'))}
            </div>
            ${u.txPeriod !== 'all' ? `<div class="toolbar"><span class="filter-chip">${icon('fa-filter')}${periodFilterLabel(u.txPeriod)}
                <button data-action="clearTxFilter" title="${esc(t('clearFilter'))}">${icon('fa-xmark')}</button></span></div>` : ''}
            <div id="txList">${txListHTML(p)}</div>`;
    }

    return backLink('people') + hero + kpis + tabBar + body;
}

function periodSelect(txs) {
    const dates = txs.map(x => x.date).filter(hasDay);
    const years = [...new Set(dates.map(d => d.slice(0, 4)))].sort().reverse();
    const months = [...new Set(dates.map(d => d.slice(0, 7)))].sort().reverse();
    const cur = state.ui.txPeriod;
    const opt = (v, label) => `<option value="${v}" ${v === cur ? 'selected' : ''}>${esc(label)}</option>`;
    let extra = '';
    if (cur.startsWith('d:') || cur === 'none') extra = opt(cur, periodFilterLabel(cur));
    return `<select class="input select" data-change="txPeriod">
        ${opt('all', t('allTime'))}${extra}
        ${years.length ? `<optgroup label="${esc(t('yearly'))}">${years.map(y => opt('y:' + y, y)).join('')}</optgroup>` : ''}
        ${months.length ? `<optgroup label="${esc(t('monthly'))}">${months.map(mo => opt('m:' + mo, fmtMonth(mo))).join('')}</optgroup>` : ''}
        ${txs.some(x => !hasDay(x.date)) && cur !== 'none' ? opt('none', t('noDate')) : ''}
    </select>`;
}

function periodFilterLabel(f) {
    if (f === 'none') return t('noDate');
    const v = f.slice(2);
    if (f.startsWith('d:')) return fmtDayLong(v);
    if (f.startsWith('m:')) return fmtMonth(v);
    return v;
}

function matchPeriod(date, f) {
    if (f === 'all') return true;
    if (f === 'none') return !hasDay(date);
    if (!hasDay(date)) return false;
    const v = f.slice(2);
    return f.startsWith('d:') ? date.slice(0, 10) === v : date.startsWith(v);
}

function txListHTML(p) {
    const u = state.ui;
    const q = u.txQuery.trim().toLowerCase();
    const txs = personTx(p)
        .filter(x => u.txType === 'all' || x.type === u.txType)
        .filter(x => matchPeriod(x.date, u.txPeriod))
        .filter(x => !q || `${x.name} ${x.note || ''}`.toLowerCase().includes(q) || String(x.price).includes(q))
        .sort(byDateDesc);

    if (!txs.length) {
        return emptyState('fa-receipt', t('noTx'), t('noTxHint'), `<div class="page-actions" style="justify-content:center">
            <button class="btn btn-income" data-action="addTx" data-type="income">${icon('fa-plus')}${t('addIncome')}</button>
            <button class="btn btn-expense" data-action="addTx" data-type="expense">${icon('fa-minus')}${t('addExpense')}</button></div>`);
    }

    const groups = new Map();
    txs.forEach(x => {
        const k = hasDay(x.date) ? x.date.slice(0, 10) : '';
        if (!groups.has(k)) groups.set(k, []);
        groups.get(k).push(x);
    });

    const rows = [...groups.entries()].map(([day, list]) => {
        const g = txTotals(list);
        return `<div class="tx-group">
            <div class="tx-group-head"><span>${day ? fmtDayLong(day) : t('noDate')}</span>
                <span class="num ${g.net < 0 ? 'c-expense' : 'c-income'}">${signed(g.net)}</span></div>
            <div class="card tx-rows">${list.map(txRowHTML).join('')}</div>
        </div>`;
    }).join('');

    const s = txTotals(txs);
    return rows + `<div class="tx-summary">
        <span>${t('income')}:<strong class="c-income">${money(s.income)}</strong></span>
        <span>${t('spent')}:<strong class="c-expense">${money(s.spent)}</strong></span>
        <span>${t('planned')}:<strong class="c-planned">${money(s.planned)}</strong></span>
        <span>${t('balance')}:<strong>${money(s.net)}</strong></span>
    </div>`;
}

function txRowHTML(x) {
    const isIncome = x.type === 'income';
    const planned = !isIncome && x.status === 'planned';
    const tone = isIncome ? 'income' : planned ? 'planned' : 'expense';
    const ic = isIncome ? 'fa-arrow-down' : planned ? 'fa-clock' : 'fa-arrow-up';
    const label = isIncome ? t('income') : planned ? t('expense') : t('statusSpent');
    return `<div class="tx-row">
        <span class="tx-icon tone-${tone}">${icon(ic)}</span>
        <div class="tx-main">
            <div class="tx-title"><span>${esc(x.name) || '—'}</span>${planned ? `<span class="badge tone-planned">${icon('fa-clock')}${t('statusPlanned')}</span>` : ''}</div>
            <div class="tx-sub">${esc(x.note) || label}</div>
        </div>
        <div class="tx-amount c-${tone}">${isIncome ? '+' : '−'}${money(x.price)}</div>
        <div class="row-actions">
            <button class="icon-btn" data-action="editTx" data-type="${x.type}" data-id="${esc(x.id)}" title="${esc(t('edit'))}">${icon('fa-pen')}</button>
            <button class="icon-btn danger" data-action="deleteTx" data-type="${x.type}" data-id="${esc(x.id)}" title="${esc(t('delete'))}">${icon('fa-trash-can')}</button>
        </div>
    </div>`;
}

function financeTable(rows, period, pid) {
    if (!rows.length) return emptyState('fa-table', t('noTx'), t('noTxHint'));
    const tot = rows.reduce((a, r) => ({ income: a.income + r.income, spent: a.spent + r.spent, planned: a.planned + r.planned, count: a.count + r.count }),
        { income: 0, spent: 0, planned: 0, count: 0 });
    const net = r => r.income - r.spent - r.planned;
    return `<div class="card table-card"><div class="table-wrap"><table class="table">
        <thead><tr>
            <th>${t('period')}</th><th class="r">${t('income')}</th><th class="r">${t('spent')}</th>
            <th class="r">${t('planned')}</th><th class="r">${t('balance')}</th><th class="r">${t('count')}</th>
        </tr></thead>
        <tbody>${rows.map(r => `
            <tr ${pid ? `class="click" data-action="drill" data-pid="${esc(pid)}" data-period="${period}" data-key="${r.key}"` : ''}>
                <td class="period-cell"><strong>${fmtPeriod(r.key, period)}</strong>${ratioBar(r.income, r.spent + r.planned)}</td>
                <td class="r c-income">${money(r.income)}</td>
                <td class="r c-expense">${money(r.spent)}</td>
                <td class="r c-planned">${money(r.planned)}</td>
                <td class="r ${net(r) < 0 ? 'c-expense' : ''}"><strong>${money(net(r))}</strong></td>
                <td class="r">${r.count}</td>
            </tr>`).join('')}
        </tbody>
        <tfoot><tr>
            <td>${t('total')}</td><td class="r c-income">${money(tot.income)}</td><td class="r c-expense">${money(tot.spent)}</td>
            <td class="r c-planned">${money(tot.planned)}</td><td class="r ${net(tot) < 0 ? 'c-expense' : ''}">${money(net(tot))}</td><td class="r">${tot.count}</td>
        </tr></tfoot>
    </table></div></div>`;
}

/* =========================================================================
   View: Debts
   ========================================================================= */
function viewDebts() {
    const addBtn = `<button class="btn btn-primary" data-action="addDebtor">${icon('fa-user-plus')}${t('addDebtor')}</button>`;
    const head = pageHead(t('debtsTitle'), t('debtsSub'), addBtn);
    if (!state.debtors.length) return head + emptyState('fa-hand-holding-dollar', t('noDebtors'), t('noDebtorsHint'), addBtn);

    const ds = state.debtors.map(debtorStats);
    const lent = sum(ds, s => s.lent), repaid = sum(ds, s => s.repaid), remaining = sum(ds, s => s.remaining);
    const activeCount = ds.filter(s => !s.paid).length;

    return head + `<div class="kpis">
            ${kpi({ label: t('totalLent'), value: money(lent), ic: 'fa-hand-holding-dollar', tone: 'accent' })}
            ${kpi({ label: t('totalRepaid'), value: money(repaid), ic: 'fa-rotate-left', tone: 'income' })}
            ${kpi({ label: t('outstandingDebt'), value: money(remaining), ic: 'fa-hourglass-half', tone: 'expense' })}
            ${kpi({ label: t('activeDebtors'), value: `${activeCount} / ${state.debtors.length}`, ic: 'fa-users', tone: 'info', sub: `${lent > 0 ? Math.round((repaid / lent) * 100) : 0}% ${t('repaid').toLowerCase()}` })}
        </div>
        <div class="section toolbar">
            ${searchBox('debtorQuery', t('searchDebtors'))}
            ${seg('debtorFilter', state.ui.debtorFilter, [
                { value: 'all', label: t('filterAll') },
                { value: 'active', label: t('active') },
                { value: 'paid', label: t('paidOff') }
            ])}
        </div>
        <div id="debtorGrid" class="card-grid">${debtorGridHTML()}</div>`;
}

function debtorGridHTML() {
    const q = state.ui.debtorQuery.trim().toLowerCase();
    const f = state.ui.debtorFilter;
    const list = state.debtors
        .map(d => ({ d, s: debtorStats(d) }))
        .filter(({ d, s }) => `${d.name} ${d.phone} ${d.note}`.toLowerCase().includes(q) && (f === 'all' || (f === 'paid' ? s.paid : !s.paid)))
        .sort((a, b) => (a.s.paid - b.s.paid) || (b.s.remaining - a.s.remaining));
    if (!list.length) return `<div class="muted-note">${t('noResults')}</div>`;
    return list.map(({ d, s }) => `
        <div class="entity-card" role="button" tabindex="0" data-action="nav" data-to="debts/${esc(d.id)}">
            <div class="entity-head">
                ${avatar(d.name)}
                <div class="entity-title"><strong>${esc(d.name)}</strong><span>${esc(d.phone || d.note) || '&nbsp;'}</span></div>
                ${statusBadge(s)}
            </div>
            <div class="entity-stats">
                <div><span>${t('originalDebt')}</span><strong>${money(s.lent)}</strong></div>
                <div><span>${t('repaid')}</span><strong class="c-income">${money(s.repaid)}</strong></div>
                <div><span>${t('remaining')}</span><strong class="${s.remaining > 0 ? 'c-expense' : ''}">${money(s.remaining)}</strong></div>
            </div>
            <div class="progress ${s.paid ? 'done' : ''}"><span style="width:${s.pct.toFixed(1)}%"></span></div>
            <div class="entity-foot">
                <span><strong>${Math.round(s.pct)}%</strong></span>
                <span>${s.lastPayment === null ? t('never') : `${t('lastPayment')}: ${fmtDate(s.lastPayment)}`}</span>
            </div>
        </div>`).join('');
}

function viewDebtor(id) {
    const d = findDebtor(id);
    if (!d) return backLink('debts') + emptyState('fa-user-slash', t('notFound'), '');
    const u = state.ui;
    const s = debtorStats(d);
    const entries = debtorEntries(d);
    const first = entries.map(x => x.date).filter(hasDay).sort()[0];

    let planLine = '';
    if (!s.paid && d.planned > 0 && s.remaining > 0) {
        const n = Math.ceil(s.remaining / d.planned - 1e-9);
        planLine = t('paymentsLeft', { n, amount: money(d.planned) });
    }

    const hero = `<div class="hero">
        ${avatar(d.name, 'lg')}
        <div class="hero-text">
            <h1>${esc(d.name)} ${statusBadge(s)}</h1>
            <div class="hero-meta">
                ${d.phone ? `<span>${icon('fa-phone')}${esc(d.phone)}</span>` : ''}
                ${d.note ? `<span>${icon('fa-note-sticky')}${esc(d.note)}</span>` : ''}
                ${first ? `<span>${icon('fa-calendar')}${t('firstRecord', { d: fmtDate(first) })}</span>` : ''}
            </div>
        </div>
        <div class="hero-actions">
            <button class="btn btn-primary" data-action="addPayment" ${s.remaining <= 0 ? 'disabled' : ''}>${icon('fa-money-bill-wave')}${t('recordRepayment')}</button>
            <button class="btn btn-ghost" data-action="addLoan">${icon('fa-plus')}${t('addMoreDebt')}</button>
            <button class="icon-btn bordered" data-action="editDebtor" title="${esc(t('editDebtor'))}">${icon('fa-pen')}</button>
            <button class="icon-btn bordered danger" data-action="deleteDebtor" title="${esc(t('deleteDebtor'))}">${icon('fa-trash-can')}</button>
        </div>
    </div>`;

    const kpis = `<div class="kpis">
        ${kpi({ label: t('originalDebt'), value: money(s.lent), ic: 'fa-hand-holding-dollar', tone: 'accent', sub: d.loans.length > 1 ? t('transactionsCount', { n: d.loans.length }) : '' })}
        ${kpi({ label: t('totalRepaid'), value: money(s.repaid), ic: 'fa-rotate-left', tone: 'income', sub: t('transactionsCount', { n: d.payments.length }) })}
        ${kpi({ label: t('remaining'), value: money(s.remaining), ic: 'fa-hourglass-half', tone: s.remaining > 0 ? 'expense' : 'income', sub: planLine })}
    </div>
    <div class="card progress-card">
        <div class="row"><span>${t('progress')}</span><strong>${Math.round(s.pct)}%</strong></div>
        <div class="progress lg ${s.paid ? 'done' : ''}"><span style="width:${s.pct.toFixed(1)}%"></span></div>
        <div class="row"><span>${t('repaidOf', { a: money(s.repaid), b: money(s.lent) })}</span>
            <span>${s.lastPayment === null ? t('never') : `${t('lastPayment')}: <strong>${fmtDate(s.lastPayment)}</strong>`}</span></div>
    </div>`;

    const tabBar = tabs('debtorTab', u.debtorTab, [
        { value: 'ledger', label: t('tabLedger'), ic: 'fa-clock-rotate-left' },
        { value: 'reports', label: t('tabReports'), ic: 'fa-table' }
    ]);

    let body;
    if (u.debtorTab === 'reports') {
        body = `<div class="toolbar">${seg('debtorReportPeriod', u.debtorReportPeriod, periodOptions())}</div>
            ${debtTable(debtReport(entries, u.debtorReportPeriod), u.debtorReportPeriod)}`;
    } else {
        body = ledgerTable(d);
    }
    return backLink('debts') + hero + kpis + tabBar + body;
}

function ledgerTable(d) {
    const rows = debtorLedger(d);
    if (!rows.length) return emptyState('fa-clock-rotate-left', t('ledgerEmpty'), '');
    return `<div class="card table-card"><div class="table-wrap"><table class="table">
        <thead><tr>
            <th>${t('date')}</th><th>${t('type')}</th><th>${t('note')}</th>
            <th class="r">${t('amount')}</th><th class="r">${t('balanceAfter')}</th><th></th>
        </tr></thead>
        <tbody>${rows.map(r => {
            const isDebt = r.kind === 'debt';
            return `<tr>
                <td><strong>${fmtDate(r.date)}</strong>${hasDay(r.date) ? `<div class="c-muted" style="font-size:12px">${CAL[state.lang].days[new Date(r.date.slice(0, 10) + 'T00:00:00').getDay()]}</div>` : ''}</td>
                <td>${isDebt
                    ? `<span class="badge tone-accent">${icon('fa-hand-holding-dollar')}${t('debtEntry')}</span>`
                    : `<span class="badge tone-income">${icon('fa-rotate-left')}${t('repayment')}</span>`}</td>
                <td class="wrap c-muted">${esc(r.note) || '—'}</td>
                <td class="r ${isDebt ? 'c-accent' : 'c-income'}"><strong>${isDebt ? '+' : '−'}${money(r.amount)}</strong></td>
                <td class="r">${money(Math.max(0, r.balance))}</td>
                <td class="r"><div class="row-actions" style="justify-content:flex-end">
                    <button class="icon-btn" data-action="${isDebt ? 'editLoan' : 'editPayment'}" data-id="${esc(r.id)}" title="${esc(t('edit'))}">${icon('fa-pen')}</button>
                    <button class="icon-btn danger" data-action="deleteEntry" data-kind="${r.kind}" data-id="${esc(r.id)}" title="${esc(t('delete'))}">${icon('fa-trash-can')}</button>
                </div></td>
            </tr>`;
        }).join('')}</tbody>
    </table></div></div>`;
}

function debtTable(rows, period) {
    if (!rows.length) return emptyState('fa-table', t('ledgerEmpty'), '');
    const tot = rows.reduce((a, r) => ({ lent: a.lent + r.lent, repaid: a.repaid + r.repaid, count: a.count + r.count }), { lent: 0, repaid: 0, count: 0 });
    const change = r => r.lent - r.repaid;
    return `<div class="card table-card"><div class="table-wrap"><table class="table">
        <thead><tr>
            <th>${t('period')}</th><th class="r">${t('debtAdded')}</th><th class="r">${t('repaid')}</th>
            <th class="r">${t('netChange')}</th><th class="r">${t('count')}</th>
        </tr></thead>
        <tbody>${rows.map(r => `<tr>
            <td class="period-cell"><strong>${fmtPeriod(r.key, period)}</strong></td>
            <td class="r c-accent">${money(r.lent)}</td>
            <td class="r c-income">${money(r.repaid)}</td>
            <td class="r ${change(r) > 0 ? 'c-expense' : 'c-income'}"><strong>${signed(change(r))}</strong></td>
            <td class="r">${r.count}</td>
        </tr>`).join('')}</tbody>
        <tfoot><tr>
            <td>${t('total')}</td><td class="r c-accent">${money(tot.lent)}</td><td class="r c-income">${money(tot.repaid)}</td>
            <td class="r ${change(tot) > 0 ? 'c-expense' : 'c-income'}">${signed(change(tot))}</td><td class="r">${tot.count}</td>
        </tr></tfoot>
    </table></div></div>`;
}

/* =========================================================================
   View: Reports
   ========================================================================= */
function viewReports() {
    const u = state.ui;
    const head = pageHead(t('reportsTitle'), t('reportsSub'));
    const scope = seg('reportsScope', u.reportsScope, [
        { value: 'finance', label: t('scopeFinance'), ic: 'fa-wallet' },
        { value: 'debts', label: t('scopeDebts'), ic: 'fa-hand-holding-dollar' }
    ]);
    const period = seg('reportsPeriod', u.reportsPeriod, periodOptions());
    const opt = (v, label) => `<option value="${esc(v)}" ${u.reportsTarget === v ? 'selected' : ''}>${esc(label)}</option>`;

    if (u.reportsScope === 'debts') {
        const debtors = u.reportsTarget === 'all' ? state.debtors : state.debtors.filter(d => d.id === u.reportsTarget);
        const entries = debtors.flatMap(debtorEntries);
        const ds = debtors.map(debtorStats);
        const select = `<select class="input select" data-change="reportsTarget">${opt('all', t('allDebtors'))}${state.debtors.map(d => opt(d.id, d.name)).join('')}</select>`;
        return head + `<div class="toolbar">${scope}${period}${select}</div>
            <div class="kpis">
                ${kpi({ label: t('totalLent'), value: money(sum(ds, s => s.lent)), ic: 'fa-hand-holding-dollar', tone: 'accent' })}
                ${kpi({ label: t('totalRepaid'), value: money(sum(ds, s => s.repaid)), ic: 'fa-rotate-left', tone: 'income' })}
                ${kpi({ label: t('outstandingDebt'), value: money(sum(ds, s => s.remaining)), ic: 'fa-hourglass-half', tone: 'expense' })}
            </div>
            <div class="section">${debtTable(debtReport(entries, u.reportsPeriod), u.reportsPeriod)}</div>`;
    }

    const people = u.reportsTarget === 'all' ? state.people : state.people.filter(p => p.id === u.reportsTarget);
    const txs = people.flatMap(personTx);
    const s = txTotals(txs);
    const pid = u.reportsTarget !== 'all' && people.length ? people[0].id : null;
    const select = `<select class="input select" data-change="reportsTarget">${opt('all', t('everyone'))}${state.people.map(p => opt(p.id, p.name)).join('')}</select>`;
    return head + `<div class="toolbar">${scope}${period}${select}</div>
        <div class="kpis">
            ${kpi({ label: t('totalIncome'), value: money(s.income), ic: 'fa-arrow-trend-up', tone: 'income' })}
            ${kpi({ label: t('totalExpenses'), value: money(s.expense), ic: 'fa-arrow-trend-down', tone: 'expense', sub: `${t('spent')}: ${money(s.spent)} · ${t('planned')}: ${money(s.planned)}` })}
            ${kpi({ label: t('balance'), value: money(s.net), ic: 'fa-scale-balanced', tone: s.net >= 0 ? 'accent' : 'expense' })}
        </div>
        <div class="section">${financeTable(financeReport(txs, u.reportsPeriod), u.reportsPeriod, pid)}</div>`;
}

/* =========================================================================
   View: Settings
   ========================================================================= */
function viewSettings() {
    const txCount = sum(state.people, p => p.incomes.length + p.expenses.length);
    const backups = loadBackups();
    const reasonLabel = { daily: t('reasonDaily'), import: t('reasonImport'), restore: t('reasonRestore'), delete: t('reasonDelete') };

    const backupList = backups.length ? `<div class="backup-list">${backups.map((b, i) => {
        const at = new Date(b.at);
        const time = isNaN(at) ? '' : `${pad(at.getHours())}:${pad(at.getMinutes())}`;
        const ppl = Array.isArray(b.people) ? b.people.length : 0;
        const dbt = Array.isArray(b.debtors) ? b.debtors.length : 0;
        return `<div class="backup-row">
            <span class="tx-icon tone-accent">${icon('fa-clock-rotate-left')}</span>
            <div class="grow">
                <div class="when">${fmtDate(b.day)} · ${time}</div>
                <div class="meta">${reasonLabel[b.reason] || ''} · ${t('statsPeople')}: ${ppl} · ${t('statsDebtors')}: ${dbt}</div>
            </div>
            <button class="btn btn-ghost btn-sm" data-action="restoreBackup" data-idx="${i}">${icon('fa-rotate-left')}${t('restore')}</button>
        </div>`;
    }).join('')}</div>` : `<div class="muted-note">${t('noBackups')}</div>`;

    return pageHead(t('settingsTitle'), t('settingsSub')) + `<div class="settings">
        <div class="card"><div class="card-body">
            <div class="setting-title">${icon('fa-language')}${t('language')}</div>
            <p class="setting-desc">${t('languageDesc')}</p>
            <div class="lang-grid">${LANGS.map(l => `
                <button class="lang-card ${l.code === state.lang ? 'on' : ''}" data-action="setLang" data-lang="${l.code}">
                    <span class="lang-code">${l.short}</span><span>${l.name}</span>${l.code === state.lang ? icon('fa-circle-check') : ''}
                </button>`).join('')}
            </div>
        </div></div>

        <div class="card"><div class="card-body">
            <div class="setting-title">${icon('fa-palette')}${t('appearance')}</div>
            <div style="margin-top:14px">
                <div class="seg">
                    <button class="seg-btn ${state.theme === 'dark' ? 'on' : ''}" data-action="setTheme" data-theme="dark">${icon('fa-moon')}<span>${t('themeDark')}</span></button>
                    <button class="seg-btn ${state.theme === 'light' ? 'on' : ''}" data-action="setTheme" data-theme="light">${icon('fa-sun')}<span>${t('themeLight')}</span></button>
                </div>
            </div>
        </div></div>

        <div class="card"><div class="card-body">
            <div class="setting-title">${icon('fa-shield-halved')}${t('dataBackup')}</div>
            <p class="setting-desc">${t('dataInfo')}</p>
            <div class="data-stats">
                <div class="data-stat"><span>${t('statsPeople')}</span><strong>${state.people.length}</strong></div>
                <div class="data-stat"><span>${t('statsTx')}</span><strong>${txCount}</strong></div>
                <div class="data-stat"><span>${t('statsDebtors')}</span><strong>${state.debtors.length}</strong></div>
            </div>
            <div class="btn-row">
                <button class="btn btn-primary" data-action="downloadBackup">${icon('fa-download')}${t('downloadBackup')}</button>
                ${canShareFiles() ? `<button class="btn btn-ghost" data-action="sendBackup">${icon('fa-paper-plane')}${t('sendBackup')}</button>` : ''}
                <button class="btn btn-ghost" data-action="restoreFile">${icon('fa-upload')}${t('restoreFile')}</button>
                <button class="btn btn-ghost" data-action="exportExcel">${icon('fa-file-excel')}${t('exportExcel')}</button>
            </div>
        </div></div>

        ${phoneCardHTML()}

        <div class="card"><div class="card-body">
            <div class="setting-title">${icon('fa-clock-rotate-left')}${t('autoBackups')}</div>
            <p class="setting-desc">${t('autoBackupsInfo')}</p>
            ${backupList}
        </div></div>
    </div>`;
}

/* =========================================================================
   Installable phone app
   ========================================================================= */
let installPrompt = null;

function isInstalled() {
    return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
}

async function installApp() {
    if (!installPrompt) return;
    installPrompt.prompt();
    await installPrompt.userChoice.catch(() => null);
    installPrompt = null;
    render();
}

function devicePlatform() {
    const ua = navigator.userAgent || '';
    if (/iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'ios';
    if (/Android/i.test(ua)) return 'android';
    return 'desktop';
}

function installBannerHTML() {
    if (isInstalled() || store.get(KEYS.installHidden) === '1') return '';
    return `<div class="install-banner">
        <img src="icons/icon-192.png" alt="" width="56" height="56">
        <div class="grow"><strong>${t('installBannerTitle')}</strong><span>${t('installBannerText')}</span></div>
        <div class="install-banner-actions">
            <button class="btn btn-light" data-action="openInstall">${icon('fa-download')}${t('downloadApp')}</button>
            <button class="icon-btn" data-action="dismissInstall" title="${esc(t('later'))}" aria-label="${esc(t('later'))}">${icon('fa-xmark')}</button>
        </div>
    </div>`;
}

function openInfoModal({ title, ic, body }) {
    $('#modalRoot').innerHTML = `<div class="modal-backdrop">
        <div class="modal" role="dialog" aria-modal="true" aria-label="${esc(title)}">
            <div class="modal-head">
                <div class="modal-icon tone-accent">${icon(ic)}</div>
                <h3>${esc(title)}</h3>
                <button type="button" class="icon-btn" data-close aria-label="${esc(t('gotIt'))}">${icon('fa-xmark')}</button>
            </div>
            ${body}
            <div class="modal-foot"><button type="button" class="btn btn-primary" data-close>${t('gotIt')}</button></div>
        </div>
    </div>`;
    modalState = { lastFocus: document.activeElement };
    const backdrop = $('#modalRoot .modal-backdrop');
    backdrop.addEventListener('mousedown', e => { if (e.target === backdrop) closeModal(); });
    backdrop.addEventListener('click', e => { if (e.target.closest('[data-close]')) closeModal(); });
    $('.modal-foot .btn', backdrop).focus();
}

// Android / desktop Chrome: the real install window. iPhone: step-by-step guide.
const WEBSITE_URL = 'https://hafizovmuhammadiqbol05-gif.github.io/finance-tracker/';

function openInstall() {
    if (installPrompt) return installApp();
    // The copy opened from a file on the computer cannot be installed: browsers install only from a website
    if (location.protocol === 'file:') {
        openInfoModal({
            title: t('installFileTitle'), ic: 'fa-desktop',
            body: `<p class="setting-desc" style="margin-top:4px">${t('installFileText')}</p>
                <a class="btn btn-primary btn-block" style="margin-top:16px" href="${WEBSITE_URL}" target="_blank" rel="noopener">${icon('fa-arrow-up-right-from-square')}${t('openWebsite')}</a>
                <div class="muted-note" style="margin-top:10px;word-break:break-all">${WEBSITE_URL}</div>`
        });
        return;
    }
    const platform = devicePlatform();
    const ua = navigator.userAgent || '';
    const steps = platform === 'ios' ? ['iosStep1', 'iosStep2', 'iosStep3']
        : platform === 'android' ? ['androidStep1', 'androidStep2', 'androidStep3']
        : ['desktopStep1', 'desktopStep2', 'desktopStep3'];
    const notSafari = platform === 'ios' && /CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua);
    openInfoModal({
        title: t('downloadApp'), ic: 'fa-mobile-screen-button',
        body: `<div class="install-hero">
                <img src="icons/icon-192.png" alt="" width="60" height="60">
                <div><strong>${t('appName')}</strong><span>${t('appTagline')}</span></div>
            </div>
            <ul class="perks">
                <li>${icon('fa-wifi')}${t('installWhy1')}</li>
                <li>${icon('fa-mobile-screen-button')}${t('installWhy2')}</li>
                <li>${icon('fa-lock')}${t('installWhy3')}</li>
            </ul>
            <div class="setting-title" style="margin-top:18px">${icon(platform === 'ios' ? 'fa-brands fa-apple' : platform === 'android' ? 'fa-brands fa-android' : 'fa-desktop')}${t('howToInstall')}</div>
            ${notSafari ? `<div class="modal-info" style="margin-top:12px">${icon('fa-circle-info')} ${t('iosSafariNote')}</div>` : ''}
            <ol class="steps numbered">${steps.map((k, i) => `<li><span class="step-n">${i + 1}</span><span>${t(k)}</span></li>`).join('')}</ol>`
    });
}

function phoneCardHTML() {
    let install;
    if (isInstalled()) {
        install = `<span class="badge tone-income">${icon('fa-circle-check')}${t('installedOk')}</span>`;
    } else {
        install = `<button class="btn btn-primary" data-action="openInstall">${icon('fa-download')}${t('downloadApp')}</button>
            <ul class="steps">
                <li>${icon('fa-brands fa-android')}<span>${t('installAndroid')}</span></li>
                <li>${icon('fa-brands fa-apple')}<span>${t('installIos')}</span></li>
            </ul>`;
    }
    return `<div class="card"><div class="card-body">
        <div class="setting-title">${icon('fa-mobile-screen-button')}${t('phoneTitle')}</div>
        <p class="setting-desc">${t('phoneDesc')}</p>
        <div class="install-box">${install}</div>
        <div class="setting-title" style="margin-top:22px">${icon('fa-right-left')}${t('moveTitle')}</div>
        <ol class="steps numbered">
            <li><span class="step-n">1</span><span>${t('moveStep1')}</span></li>
            <li><span class="step-n">2</span><span>${t('moveStep2')}</span></li>
            <li><span class="step-n">3</span><span>${t('moveStep3')}</span></li>
        </ol>
    </div></div>`;
}

window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    installPrompt = e;
    if (!modalState) render();
});

window.addEventListener('appinstalled', () => {
    installPrompt = null;
    if (!modalState) render();
});

/* =========================================================================
   Rendering & routing
   ========================================================================= */
function parseRoute() {
    const [view, id] = location.hash.replace(/^#\/?/, '').split('/');
    const known = ['dashboard', 'people', 'debts', 'reports', 'settings'];
    return { view: known.includes(view) ? view : 'dashboard', id: id ? decodeURIComponent(id) : null };
}

function go(path) {
    const target = '#/' + path;
    if (location.hash === target) render();
    else location.hash = target;
}

function resetDetailUi() {
    Object.assign(state.ui, { personTab: 'transactions', txType: 'all', txPeriod: 'all', txQuery: '', debtorTab: 'ledger' });
}

function render() {
    const root = document.documentElement;
    root.lang = state.lang;
    root.dataset.theme = state.theme;

    const locked = session.status !== 'local' && session.status !== 'in';
    document.body.classList.toggle('locked', locked);
    $('#sidebar').innerHTML = sidebarHTML();
    $('#topbar').innerHTML = topbarHTML();
    $('#bottomNav').innerHTML = locked ? '' : bottomNavHTML();
    if (locked) {
        $('#view').innerHTML = authViewHTML();
        document.title = `${t(session.status === 'verify' ? 'verifyTitle' : 'login')} · ${t('appName')}`;
        return;
    }

    const { view, id } = state.route;
    let html, title;
    if (view === 'people' && id) {
        html = viewPerson(id);
        title = findPerson(id)?.name || t('navPeople');
    } else if (view === 'debts' && id) {
        html = viewDebtor(id);
        title = findDebtor(id)?.name || t('navDebts');
    } else {
        const views = { dashboard: viewDashboard, people: viewPeople, debts: viewDebts, reports: viewReports, settings: viewSettings };
        html = views[view]();
        title = t(NAV.find(n => n.view === view).label);
    }
    $('#view').innerHTML = html;
    document.title = `${title} · ${t('appName')}`;
}

// Re-render only the list that a search box controls, so typing keeps focus
function renderPartial(key) {
    if (key === 'peopleQuery') $('#peopleGrid').innerHTML = peopleGridHTML();
    else if (key === 'debtorQuery') $('#debtorGrid').innerHTML = debtorGridHTML();
    else if (key === 'txQuery') {
        const p = findPerson(state.route.id);
        if (p) $('#txList').innerHTML = txListHTML(p);
    }
}

/* =========================================================================
   Modal forms, confirm dialogs, toasts
   ========================================================================= */
/* =========================================================================
   Account: log in / log out, CEO workspace, sync status
   ========================================================================= */
// local: no sign-in set up (works as before) · loading · out · verify · in
const session = { status: 'local', user: null, ws: null, mode: 'login', busy: false, error: '', notice: '' };

function isCeo() {
    return session.status === 'in' && session.ws === 'ceo';
}

function syncInfo() {
    const map = {
        synced: ['ok', 'fa-cloud', 'syncSynced'],
        syncing: ['busy', 'fa-arrows-rotate', 'syncSyncing'],
        offline: ['off', 'fa-cloud-arrow-up', 'syncOffline'],
        error: ['err', 'fa-triangle-exclamation', 'syncError'],
        idle: ['busy', 'fa-arrows-rotate', 'syncSyncing']
    };
    const [tone, ic, label] = map[Cloud.status] || map.idle;
    return { tone, ic, label: t(label) };
}

function accountHTML() {
    if (session.status === 'local') return '';
    if (window.APP_AUTH) {
        if (session.status !== 'in') return `<button class="btn btn-ghost btn-sm account-login" data-action="focusLogin">${icon('fa-right-to-bracket')}<span>${t('login')}</span></button>`;
        return `<div class="account-wrap">
            <button class="account-btn" data-action="toggleAccountMenu" aria-haspopup="true">
                <span class="account-avatar" style="--h:260">${icon('fa-user-tie')}</span>
                <span class="role-badge">${t('roleCeo')}</span>
            </button>
            <div class="menu account-menu" id="accountMenu" hidden>
                <div class="account-head"><span class="role-line">${icon('fa-crown')} ${t('roleCeo')}</span></div>
                <button class="menu-item danger" data-action="logout">${icon('fa-right-from-bracket')}<span>${t('logout')}</span></button>
            </div>
        </div>`;
    }
    if (session.status !== 'in') {
        if (session.status === 'loading') return '';
        return `<button class="btn btn-ghost btn-sm account-login" data-action="focusLogin">${icon('fa-right-to-bracket')}<span>${t('login')}</span></button>`;
    }
    const u = session.user;
    const name = u.displayName || u.email;
    const sync = syncInfo();
    return `<div class="account-wrap">
        <button class="account-btn" data-action="toggleAccountMenu" aria-haspopup="true" title="${esc(u.email)}">
            <span class="account-avatar" style="--h:${hue(u.email)}">${u.photoURL ? `<img src="${esc(u.photoURL)}" alt="" referrerpolicy="no-referrer">` : esc(initials(name))}</span>
            <span class="sync-dot ${sync.tone}" id="syncDot"></span>
            ${isCeo() ? `<span class="role-badge">${t('roleCeo')}</span>` : ''}
        </button>
        <div class="menu account-menu" id="accountMenu" hidden>
            <div class="account-head">
                <span class="muted">${t('signedInAs')}</span>
                <strong>${esc(u.email)}</strong>
                <span class="role-line">${icon(isCeo() ? 'fa-crown' : 'fa-user')} ${t(isCeo() ? 'roleCeo' : 'roleUser')}</span>
            </div>
            <div class="account-sync ${sync.tone}" id="syncLine">${icon(sync.ic)}<span>${sync.label}</span></div>
            <button class="menu-item danger" data-action="logout">${icon('fa-right-from-bracket')}<span>${t('logout')}</span></button>
        </div>
    </div>`;
}

// Called by cloud.js whenever the sync state changes
function updateSyncChip() {
    const dot = $('#syncDot');
    const line = $('#syncLine');
    if (!dot && !line) return;
    const sync = syncInfo();
    if (dot) dot.className = `sync-dot ${sync.tone}`;
    if (line) {
        line.className = `account-sync ${sync.tone}`;
        line.innerHTML = `${icon(sync.ic)}<span>${sync.label}</span>`;
    }
}

function authViewHTML() {
    if (window.APP_AUTH) {
        return `<div class="auth-wrap"><div class="auth-card">
            <div class="auth-logo">${icon('fa-wallet')}</div>
            <h1>${t('authTitle')}</h1>
            <p class="auth-sub">${t('authSubLocal')}</p>
            <form id="authForm" novalidate>
                <label class="field"><span class="field-label">${t('loginName')}</span>
                    <input class="input" type="text" name="email" id="authEmail" autocomplete="username" autocapitalize="none" spellcheck="false" value="${esc(session.email || '')}" required></label>
                <label class="field"><span class="field-label">${t('authPassword')}</span>
                    <input class="input" type="password" name="password" autocomplete="current-password" required></label>
                ${session.error ? `<div class="form-error">${esc(session.error)}</div>` : ''}
                <button type="submit" class="btn btn-primary btn-block" ${session.busy ? 'disabled' : ''}>${icon('fa-right-to-bracket')}${t('login')}</button>
            </form>
            <div class="auth-private">${icon('fa-lock')}${t('privateNote')}</div>
        </div></div>`;
    }
    if (session.status === 'loading') {
        return `<div class="auth-wrap"><div class="auth-card center">
            <div class="auth-logo">${icon('fa-wallet')}</div>
            <div class="spinner"></div><p class="muted">${t('loadingAccount')}</p>
        </div></div>`;
    }
    const msg = `${session.error ? `<div class="form-error">${esc(session.error)}</div>` : ''}${session.notice ? `<div class="auth-notice">${icon('fa-circle-check')}<span>${esc(session.notice)}</span></div>` : ''}`;
    if (session.status === 'verify') {
        return `<div class="auth-wrap"><div class="auth-card">
            <div class="auth-logo">${icon('fa-envelope-circle-check')}</div>
            <h1>${t('verifyTitle')}</h1>
            <p class="auth-sub">${t('verifyText', { email: `<strong>${esc(session.user.email)}</strong>` })}</p>
            ${msg}
            <button class="btn btn-primary btn-block" data-action="verifyCheck" ${session.busy ? 'disabled' : ''}>${icon('fa-circle-check')}${t('verifyDone')}</button>
            <button class="btn btn-ghost btn-block" data-action="verifyResend" ${session.busy ? 'disabled' : ''}>${icon('fa-paper-plane')}${t('verifyResend')}</button>
            <button class="link-btn" data-action="logout">${t('logout')}</button>
        </div></div>`;
    }
    const signup = session.mode === 'signup';
    return `<div class="auth-wrap"><div class="auth-card">
        <div class="auth-logo">${icon('fa-wallet')}</div>
        <h1>${t(signup ? 'signupTitle' : 'authTitle')}</h1>
        <p class="auth-sub">${t('authSub')}</p>
        <button class="btn btn-ghost btn-block google-btn" data-action="loginGoogle" ${session.busy ? 'disabled' : ''}>${icon('fa-brands fa-google')}${t('continueGoogle')}</button>
        <div class="auth-or"><span>${t('orDivider')}</span></div>
        <form id="authForm" novalidate>
            <label class="field"><span class="field-label">${t('authEmail')}</span>
                <input class="input" type="email" name="email" id="authEmail" autocomplete="email" inputmode="email" placeholder="name@gmail.com" value="${esc(session.email || '')}" required></label>
            <label class="field"><span class="field-label">${t('authPassword')}</span>
                <input class="input" type="password" name="password" autocomplete="${signup ? 'new-password' : 'current-password'}" minlength="6" required>
                ${signup ? `<span class="field-hint">${t('passwordHint')}</span>` : ''}</label>
            ${msg}
            <button type="submit" class="btn btn-primary btn-block" ${session.busy ? 'disabled' : ''}>${icon(signup ? 'fa-user-plus' : 'fa-right-to-bracket')}${t(signup ? 'signup' : 'login')}</button>
        </form>
        ${signup ? '' : `<button class="link-btn" data-action="resetPassword">${t('forgotPassword')}</button>`}
        <div class="auth-switch">${t(signup ? 'haveAccount' : 'noAccount')} <button class="link-btn" data-action="authMode" data-mode="${signup ? 'login' : 'signup'}">${t(signup ? 'login' : 'signup')}</button></div>
        <div class="auth-private">${icon('fa-lock')}${t('privateNote')}</div>
    </div></div>`;
}

function setSession(patch) {
    Object.assign(session, patch);
    if (!modalState) render();
}

function authError(e) {
    console.error(e);
    const key = cloudErrorKey(e);
    if (key === null) return setSession({ busy: false });
    setSession({ busy: false, error: t(key), notice: '' });
}

async function runAuth(task) {
    if (session.busy) return;
    setSession({ busy: true, error: '', notice: '' });
    try {
        await task();
        if (session.busy) setSession({ busy: false });
    } catch (e) {
        authError(e);
    }
}

function lockMessage(until) {
    const mins = Math.max(1, Math.ceil((until - Date.now()) / 60000));
    return t('errLocked', { time: `${pad(until.getHours())}:${pad(until.getMinutes())}`, n: mins });
}

// Email + password login with the shared wrong-password lock
async function passwordLogin(email, password) {
    const locked = await guardLockedUntil(email);
    if (locked) {
        setSession({ busy: false, error: lockMessage(locked) });
        return;
    }
    try {
        await cloudSignIn(email, password);
        guardReset(email);
    } catch (e) {
        if (cloudErrorKey(e) !== 'errLogin') throw e;
        const r = await guardFail(email);
        if (r.lockedUntil) setSession({ busy: false, error: lockMessage(r.lockedUntil) });
        else setSession({ busy: false, error: t('errLogin') + (r.left ? ' ' + t('attemptsLeft', { n: r.left }) : '') });
    }
}

/* ---------- Password login (accounts from .env, see build_phone_app.py) ----------
   The site only holds a salted PBKDF2 fingerprint of "name + password", never the
   password itself. Wrong tries are counted on this device. */
const LOGIN_KEY = 'finance_app_login';
const LOCK_KEY = 'finance_app_login_lock';

async function loginFingerprint(name, password, salt, iterations) {
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey('raw', enc.encode(name.trim().toLowerCase() + '\n' + password), 'PBKDF2', false, ['deriveBits']);
    const saltBytes = Uint8Array.from(salt.match(/../g).map(h => parseInt(h, 16)));
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: saltBytes, iterations }, key, 256);
    return [...new Uint8Array(bits)].map(b => b.toString(16).padStart(2, '0')).join('');
}

function localLock() {
    const v = readJSON(LOCK_KEY).value;
    return v && typeof v === 'object' ? v : { fails: 0, until: 0 };
}

function hasValidLogin() {
    const saved = store.get(LOGIN_KEY);
    return !!saved && window.APP_AUTH.accounts.some(a => a.hash === saved);
}

/* ---------- Your data, delivered with the website ----------
   data-bundle.js holds your data encrypted (AES-256-GCM). It is unlocked with
   the login name + password and combined into this device's data once per
   version, so nothing already on the device is lost or duplicated. */
const BUNDLE_KEY = 'finance_app_bundle_imported';

function bundlePending() {
    const b = window.APP_DATA_BUNDLE;
    return !!(b && b.id && store.get(BUNDLE_KEY) !== b.id);
}

async function openBundle(name, password) {
    const b = window.APP_DATA_BUNDLE;
    const hex = h => Uint8Array.from(h.match(/../g).map(x => parseInt(x, 16)));
    const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(name.trim().toLowerCase() + '\n' + password), 'PBKDF2', false, ['deriveKey']);
    for (const a of b.accounts) {
        const wrapKey = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: hex(a.salt), iterations: b.iterations },
            base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
        let raw;
        try {
            raw = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: hex(a.iv) }, wrapKey, b64(a.data));
        } catch (e) {
            continue; // locked for the other login
        }
        const dataKey = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
        const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: hex(b.iv) }, dataKey, b64(b.data));
        return JSON.parse(new TextDecoder().decode(plain));
    }
    return null;
}

async function importBundle(name, password) {
    if (!bundlePending()) return;
    try {
        const data = await openBundle(name, password);
        if (!data) return;
        snapshot('import');  // the device's previous web data stays in its automatic backups
        if (data.mode === 'replace') {
            // Clear this device's web data and load exactly the transferred data
            applyData(data.people, data.debtors, data.deleted || {});
            const st = data.settings || {};
            if (st.lang && I18N[st.lang]) { state.lang = st.lang; store.set(KEYS.lang, st.lang); }
            if (st.theme === 'light' || st.theme === 'dark') { state.theme = st.theme; store.set(KEYS.theme, st.theme); }
        } else {
            mergeData(data.people, data.debtors, data.deleted, true);
        }
        store.set(BUNDLE_KEY, window.APP_DATA_BUNDLE.id);
        toast(t('bundleLoaded', { p: data.people.length, d: data.debtors.length }));
    } catch (e) {
        console.error('Could not load the data bundle', e);
        toast(t('errGeneric'), 'error');
    }
}

async function localPasswordLogin(name, password) {
    const cfg = window.APP_AUTH;
    const lock = localLock();
    if (lock.until > Date.now()) return setSession({ busy: false, error: lockMessage(new Date(lock.until)) });

    let match = null;
    for (const a of cfg.accounts) {
        if (await loginFingerprint(name, password, a.salt, cfg.iterations) === a.hash) { match = a; break; }
    }
    if (match) {
        store.set(LOCK_KEY, JSON.stringify({ fails: 0, until: 0 }));
        store.set(LOGIN_KEY, match.hash);
        loadData();
        await importBundle(name, password);
        if (typeof syncUnlock === 'function') await syncUnlock(name, password);
        setSession({ status: 'in', busy: false, error: '' });
        if (typeof syncStart === 'function') syncStart();
        toast(t('welcomeUser', { name: t('roleCeo') }));
    } else {
        const fails = (lock.until ? 0 : lock.fails || 0) + 1;
        if (fails >= cfg.maxAttempts) {
            const until = Date.now() + cfg.blockMinutes * 60000;
            store.set(LOCK_KEY, JSON.stringify({ fails: 0, until }));
            setSession({ busy: false, error: lockMessage(new Date(until)) });
        } else {
            store.set(LOCK_KEY, JSON.stringify({ fails, until: 0 }));
            setSession({ busy: false, error: t('errLogin') + ' ' + t('attemptsLeft', { n: cfg.maxAttempts - fails }) });
        }
    }
}

let authRun = 0;

async function onAuthChange(user) {
    const run = ++authRun;
    stopSync();
    if (!user) {
        keySuffix = '';
        clearData();
        setSession({ status: 'out', user: null, ws: null, busy: false });
        return;
    }
    session.email = user.email || '';
    if (!user.emailVerified) {
        clearData();
        setSession({ status: 'verify', user, ws: null });
        return;
    }
    setSession({ status: 'loading', user, error: '', notice: '' });
    let ws;
    try {
        ws = await cloudWorkspaceFor(user);
    } catch (e) {
        if (run !== authRun) return;
        authError(e);
        setSession({ status: 'out', user: null });
        return;
    }
    if (run !== authRun) return;
    keySuffix = ws === 'ceo' ? '' : '@' + user.uid;
    loadData();
    setSession({ status: 'in', ws, busy: false, error: '', notice: '' });
    startSync(ws);
    toast(t('welcomeUser', { name: user.displayName || user.email }));
}

let modalState = null;

function fieldHTML(f) {
    const label = `<span class="field-label">${f.label}${f.optional ? ` <em>(${t('optional')})</em>` : ''}</span>`;
    const hint = f.hint ? `<span class="field-hint">${f.hint}</span>` : '';
    const v = f.value ?? '';
    if (f.type === 'segment') {
        return `<div class="field" data-field="${f.name}">${label}
            <div class="seg seg-full">${f.options.map(o => `
                <button type="button" class="seg-btn ${o.value === v ? 'on' : ''} ${o.tone ? 't-' + o.tone : ''}" data-seg-value="${o.value}">${o.ic ? icon(o.ic) : ''}<span>${o.label}</span></button>`).join('')}
            </div>
            <input type="hidden" name="${f.name}" value="${esc(v)}">${hint}</div>`;
    }
    if (f.type === 'textarea') {
        return `<label class="field" data-field="${f.name}">${label}<textarea class="input" name="${f.name}" rows="2" placeholder="${esc(f.placeholder || '')}">${esc(v)}</textarea>${hint}</label>`;
    }
    const attrs = f.type === 'number' ? 'step="any" min="0" inputmode="decimal"' : '';
    const list = f.suggestions && f.suggestions.length ? `list="dl-${f.name}"` : '';
    const datalist = list ? `<datalist id="dl-${f.name}">${f.suggestions.map(s => `<option value="${esc(s)}">`).join('')}</datalist>` : '';
    return `<label class="field" data-field="${f.name}">${label}
        <input class="input" type="${f.type || 'text'}" name="${f.name}" value="${esc(v)}" placeholder="${esc(f.placeholder || '')}" ${attrs} ${list} autocomplete="off">${datalist}${hint}</label>`;
}

function openForm(cfg) {
    const fields = cfg.fields || [];
    const rows = [];
    for (let i = 0; i < fields.length; i++) {
        const f = fields[i];
        if (f.half && fields[i + 1] && fields[i + 1].half) {
            rows.push(`<div class="field-row">${fieldHTML(f)}${fieldHTML(fields[i + 1])}</div>`);
            i++;
        } else {
            rows.push(fieldHTML(f));
        }
    }
    $('#modalRoot').innerHTML = `<div class="modal-backdrop">
        <div class="modal" role="dialog" aria-modal="true" aria-label="${esc(cfg.title)}">
            <div class="modal-head">
                <div class="modal-icon tone-${cfg.tone || 'accent'}">${icon(cfg.ic || 'fa-pen')}</div>
                <h3>${esc(cfg.title)}</h3>
                <button type="button" class="icon-btn" data-close aria-label="${esc(t('cancel'))}">${icon('fa-xmark')}</button>
            </div>
            ${cfg.info ? `<div class="modal-info">${cfg.info}</div>` : ''}
            <form novalidate>
                ${rows.join('')}
                <div class="form-error" hidden></div>
                <div class="modal-foot">
                    <button type="button" class="btn btn-ghost" data-close>${t('cancel')}</button>
                    <button type="submit" class="btn btn-${cfg.submitTone || 'primary'}">${cfg.submitLabel || t('save')}</button>
                </div>
            </form>
        </div>
    </div>`;

    const backdrop = $('#modalRoot .modal-backdrop');
    const form = $('form', backdrop);
    modalState = { cfg, lastFocus: document.activeElement };

    const values = () => {
        const out = {};
        new FormData(form).forEach((v, k) => { out[k] = typeof v === 'string' ? v.trim() : v; });
        return out;
    };
    const refreshVisibility = () => {
        const v = values();
        fields.forEach(f => {
            if (!f.showIf) return;
            const el = $(`[data-field="${f.name}"]`, form);
            if (el) el.hidden = !f.showIf(v);
        });
    };

    backdrop.addEventListener('mousedown', e => {
        if (e.target === backdrop) closeModal();
    });
    backdrop.addEventListener('click', e => {
        if (e.target.closest('[data-close]')) closeModal();
        const segBtn = e.target.closest('[data-seg-value]');
        if (segBtn) {
            const wrap = segBtn.closest('.field');
            wrap.querySelectorAll('.seg-btn').forEach(b => b.classList.toggle('on', b === segBtn));
            $('input[type="hidden"]', wrap).value = segBtn.dataset.segValue;
            refreshVisibility();
        }
    });
    form.addEventListener('submit', e => {
        e.preventDefault();
        const v = values();
        const errorBox = $('.form-error', form);
        for (const f of fields) {
            const el = $(`[data-field="${f.name}"]`, form);
            if (el && el.hidden) continue;
            if (f.required && !v[f.name]) return showError(errorBox, `${f.label}: ${t('required')}`, f.name);
            if (f.type === 'number' && v[f.name] !== '' && v[f.name] !== undefined) {
                const n = parseFloat(v[f.name]);
                if (!Number.isFinite(n) || n < 0 || (f.positive && n <= 0)) return showError(errorBox, `${f.label}: ${t('invalidAmount')}`, f.name);
            }
        }
        const err = cfg.onSubmit(v);
        if (err) return showError(errorBox, err);
        closeModal();
    });

    refreshVisibility();
    const firstInput = form.querySelector(cfg.focus ? `[name="${cfg.focus}"]` : 'input:not([type="hidden"]), textarea');
    (firstInput || $('button[type="submit"]', form)).focus();
}

function showError(box, message, fieldName) {
    box.textContent = message;
    box.hidden = false;
    if (fieldName) {
        const input = box.closest('form').querySelector(`[name="${fieldName}"]`);
        if (input && input.type !== 'hidden') input.focus();
    }
}

function closeModal() {
    if (!modalState) return;
    const { lastFocus } = modalState;
    modalState = null;
    $('#modalRoot').innerHTML = '';
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
}

function confirmDialog({ title, message, confirmLabel, onConfirm, tone = 'danger', ic = 'fa-triangle-exclamation' }) {
    openForm({
        title, ic, tone, info: esc(message), fields: [],
        submitLabel: confirmLabel || t('delete'),
        submitTone: tone === 'danger' ? 'danger' : 'primary',
        onSubmit: () => { onConfirm(); }
    });
}

function toast(message, kind = 'success') {
    const el = document.createElement('div');
    el.className = `toast ${kind}`;
    el.innerHTML = `${icon(kind === 'error' ? 'fa-circle-exclamation' : 'fa-circle-check')}<span>${esc(message)}</span>`;
    $('#toastRoot').appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));
    setTimeout(() => {
        el.classList.remove('show');
        setTimeout(() => el.remove(), 250);
    }, kind === 'error' ? 7000 : 2200);
}

function flashSaved() {
    const chip = $('#saveChip');
    if (!chip) return;
    chip.classList.remove('flash');
    void chip.offsetWidth;
    chip.classList.add('flash');
}

/* =========================================================================
   Actions: people & transactions
   ========================================================================= */
function txForm(p, type, item) {
    const isEdit = !!item;
    const names = [...new Set([...p.incomes, ...p.expenses].map(x => x.name).filter(Boolean))].slice(0, 60);
    openForm({
        title: isEdit ? t('editTransaction') : (type === 'income' ? t('addIncome') : t('addExpense')),
        ic: isEdit ? 'fa-pen' : (type === 'income' ? 'fa-arrow-down' : 'fa-arrow-up'),
        tone: type === 'income' ? 'income' : 'expense',
        focus: 'price',
        fields: [
            {
                name: 'type', label: t('type'), type: 'segment', value: type, options: [
                    { value: 'income', label: t('income'), ic: 'fa-arrow-down', tone: 'income' },
                    { value: 'expense', label: t('expense'), ic: 'fa-arrow-up', tone: 'expense' }
                ]
            },
            { name: 'price', label: `${t('amount')} (${t('cur')})`, type: 'number', value: isEdit ? item.price : '', placeholder: '0', required: true, positive: true, half: true },
            { name: 'date', label: t('date'), type: 'date', value: isEdit ? item.date.slice(0, 10) : todayISO(), optional: true, half: true },
            { name: 'name', label: t('description'), value: isEdit ? item.name : '', placeholder: t('descriptionPh'), required: true, suggestions: names },
            {
                name: 'status', label: t('status'), type: 'segment', value: isEdit && item.status === 'planned' ? 'planned' : 'spent',
                showIf: v => v.type === 'expense', options: [
                    { value: 'spent', label: t('statusSpent'), ic: 'fa-check' },
                    { value: 'planned', label: t('statusPlanned'), ic: 'fa-clock', tone: 'planned' }
                ]
            },
            { name: 'note', label: t('note'), type: 'textarea', value: isEdit ? (item.note || '') : '', placeholder: t('notePh'), optional: true }
        ],
        onSubmit: v => {
            if (p) p = findPerson(p.id) || p;  // the record as it is now, even if a sync ran meanwhile
            const data = { name: v.name, price: num(v.price), date: v.date || '', note: v.note || '' };
            if (isEdit) {
                const fromList = type === 'income' ? p.incomes : p.expenses;
                const idx = fromList.findIndex(x => x.id === item.id);
                if (idx < 0) return;
                const original = fromList[idx];
                Object.assign(original, data, { updatedAt: now() });
                if (v.type === 'expense') original.status = v.status === 'planned' ? 'planned' : 'spent';
                else delete original.status;
                if (v.type !== type) {
                    // Moved between income and expense lists
                    fromList.splice(idx, 1);
                    (v.type === 'income' ? p.incomes : p.expenses).push(original);
                }
            } else {
                const entry = { id: uid(), ...data, updatedAt: now() };
                if (v.type === 'expense') {
                    entry.status = v.status === 'planned' ? 'planned' : 'spent';
                    p.expenses.push(entry);
                } else {
                    p.incomes.push(entry);
                }
            }
            persist();
            render();
            toast(t('toastSaved'));
        }
    });
}

function personForm(p) {
    openForm({
        title: p ? t('editPerson') : t('addPerson'),
        ic: p ? 'fa-pen' : 'fa-user-plus',
        fields: [{ name: 'name', label: t('personName'), value: p ? p.name : '', placeholder: t('personNamePh'), required: true }],
        onSubmit: v => {
            if (p) p = findPerson(p.id) || p;  // the record as it is now, even if a sync ran meanwhile
            if (p) {
                p.name = v.name;
                p.updatedAt = now();
                persist();
                render();
            } else {
                const person = { id: uid(), name: v.name, incomes: [], expenses: [], debts: [], updatedAt: now() };
                state.people.push(person);
                persist();
                go('people/' + person.id);
            }
            toast(t('toastSaved'));
        }
    });
}

/* =========================================================================
   Actions: debtors
   ========================================================================= */
function debtorForm(d) {
    const fields = [
        { name: 'name', label: t('debtorName'), value: d ? d.name : '', placeholder: t('debtorNamePh'), required: true }
    ];
    if (!d) {
        fields.push(
            { name: 'amount', label: `${t('initialDebtAmount')} (${t('cur')})`, type: 'number', placeholder: '0', required: true, positive: true, half: true },
            { name: 'date', label: t('debtDate'), type: 'date', value: todayISO(), optional: true, half: true }
        );
    }
    fields.push(
        { name: 'planned', label: `${t('plannedInstallment')} (${t('cur')})`, type: 'number', value: d && d.planned ? d.planned : '', placeholder: '0', optional: true, hint: t('plannedInstallmentHint'), half: true },
        { name: 'phone', label: t('phone'), type: 'tel', value: d ? d.phone : '', placeholder: '+992 …', optional: true, half: true },
        { name: 'note', label: t('note'), type: 'textarea', value: d ? d.note : '', placeholder: t('notePh'), optional: true }
    );
    openForm({
        title: d ? t('editDebtor') : t('addDebtor'),
        ic: d ? 'fa-pen' : 'fa-hand-holding-dollar',
        fields,
        onSubmit: v => {
            if (d) d = findDebtor(d.id) || d;  // the record as it is now, even if a sync ran meanwhile
            if (d) {
                Object.assign(d, { name: v.name, phone: v.phone || '', note: v.note || '', planned: num(v.planned), updatedAt: now() });
                persist();
                render();
            } else {
                const debtor = normalizeDebtor({
                    id: uid(), name: v.name, phone: v.phone || '', note: v.note || '', planned: num(v.planned),
                    createdAt: todayISO(), updatedAt: now(),
                    loans: [{ id: uid(), amount: num(v.amount), date: v.date || '', note: '', updatedAt: now() }],
                    payments: []
                });
                state.debtors.push(debtor);
                persist();
                go('debts/' + debtor.id);
            }
            toast(t('toastSaved'));
        }
    });
}

function loanForm(d, loan) {
    const s = debtorStats(d);
    openForm({
        title: loan ? t('editDebtEntry') : t('addMoreDebt'),
        ic: 'fa-hand-holding-dollar',
        info: `${esc(d.name)} · ${t('remaining')}: <strong>${money(s.remaining)}</strong>`,
        fields: [
            { name: 'amount', label: `${t('amount')} (${t('cur')})`, type: 'number', value: loan ? loan.amount : '', placeholder: '0', required: true, positive: true, half: true },
            { name: 'date', label: t('date'), type: 'date', value: loan ? loan.date.slice(0, 10) : todayISO(), optional: true, half: true },
            { name: 'note', label: t('note'), type: 'textarea', value: loan ? loan.note : '', placeholder: t('notePh'), optional: true }
        ],
        onSubmit: v => {
            if (d) d = findDebtor(d.id) || d;  // the record as it is now, even if a sync ran meanwhile
            const amount = num(v.amount);
            const newLent = s.lent - (loan ? loan.amount : 0) + amount;
            if (newLent + 0.005 < s.repaid) return t('loanBelowRepaid', { amount: money(s.repaid) });
            if (loan) Object.assign(loan, { amount, date: v.date || '', note: v.note || '', updatedAt: now() });
            else d.loans.push({ id: uid(), amount, date: v.date || '', note: v.note || '', updatedAt: now() });
            persist();
            render();
            toast(t('toastSaved'));
        }
    });
}

function paymentForm(d, payment) {
    const s = debtorStats(d);
    const limit = s.remaining + (payment ? payment.amount : 0);
    const suggested = payment ? payment.amount : (d.planned > 0 ? Math.min(d.planned, s.remaining) : s.remaining);
    openForm({
        title: payment ? t('editRepayment') : t('recordRepayment'),
        ic: 'fa-money-bill-wave',
        tone: 'income',
        submitLabel: t('save'),
        info: `${esc(d.name)} · ${t('remaining')}: <strong>${money(s.remaining)}</strong>`,
        fields: [
            { name: 'amount', label: `${t('amount')} (${t('cur')})`, type: 'number', value: suggested || '', placeholder: '0', required: true, positive: true, half: true },
            { name: 'date', label: t('date'), type: 'date', value: payment ? payment.date.slice(0, 10) : todayISO(), optional: true, half: true },
            { name: 'note', label: t('note'), type: 'textarea', value: payment ? payment.note : '', placeholder: t('notePh'), optional: true }
        ],
        onSubmit: v => {
            if (d) d = findDebtor(d.id) || d;  // the record as it is now, even if a sync ran meanwhile
            const amount = num(v.amount);
            if (amount > limit + 0.005) return t('exceedsRemaining', { amount: money(limit) });
            if (payment) Object.assign(payment, { amount, date: v.date || '', note: v.note || '', updatedAt: now() });
            else d.payments.push({ id: uid(), amount, date: v.date || '', note: v.note || '', updatedAt: now() });
            persist();
            render();
            toast(t('toastSaved'));
        }
    });
}

/* =========================================================================
   Backup files & Excel export
   ========================================================================= */
function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function backupFile() {
    const data = { app: 'FinanceTracker', version: 3, exportedAt: now(), people: state.people, debtors: state.debtors, deleted: state.deleted };
    const name = `FinanceTracker_backup_${todayISO()}.json`;
    return { blob: new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), name };
}

function downloadBackup() {
    const { blob, name } = backupFile();
    downloadBlob(blob, name);
}

function canShareFiles() {
    try {
        return !!(navigator.canShare && navigator.canShare({ files: [new File(['{}'], 'x.json', { type: 'application/json' })] }));
    } catch (e) {
        return false;
    }
}

// On a phone this opens the share sheet (Telegram, WhatsApp, email…)
async function sendBackup() {
    const { blob, name } = backupFile();
    const file = new File([blob], name, { type: 'application/json' });
    try {
        await navigator.share({ files: [file], title: name });
    } catch (e) {
        if (e && e.name !== 'AbortError') downloadBlob(blob, name);
    }
}

function handleRestoreFile(file) {
    const reader = new FileReader();
    reader.onload = () => {
        let parsed;
        try { parsed = JSON.parse(reader.result); } catch (e) { parsed = null; }
        let people = null, debtors = [], deleted = {};
        if (Array.isArray(parsed)) people = parsed;
        else if (parsed && Array.isArray(parsed.people)) {
            people = parsed.people;
            debtors = Array.isArray(parsed.debtors) ? parsed.debtors : [];
            deleted = parsed.deleted && typeof parsed.deleted === 'object' ? parsed.deleted : {};
        }
        if (!people) return toast(t('importBad'), 'error');
        const c = recordCounts(people, debtors);
        const when = parsed && parsed.exportedAt ? fmtDate(String(parsed.exportedAt).slice(0, 10)) : esc(file.name);
        openForm({
            title: t('importTitle'), ic: 'fa-upload',
            info: `<strong>${t('fileFrom', { d: when, p: c.p, t: c.t, d2: c.d })}</strong><br><br>${t('importInfo')}`,
            submitLabel: t('importBtn'),
            fields: [{
                name: 'mode', label: t('restoreFile'), type: 'segment', value: 'merge', options: [
                    { value: 'merge', label: t('modeMerge'), ic: 'fa-code-merge', tone: 'income' },
                    { value: 'replace', label: t('modeReplace'), ic: 'fa-arrows-rotate', tone: 'expense' }
                ]
            }],
            onSubmit: v => {
                snapshot('import');
                if (v.mode === 'replace') {
                    applyData(people, debtors, deleted);
                    toast(t('restoreDone'));
                } else {
                    mergeData(people, debtors, deleted);
                    toast(t('mergeDone', recordCounts(state.people, state.debtors)));
                }
                render();
            }
        });
    };
    reader.readAsText(file);
}

async function exportExcel() {
    if (typeof ExcelJS === 'undefined') return toast(t('excelLoading'), 'error');

    const wb = new ExcelJS.Workbook();
    wb.creator = 'FinanceTracker';
    wb.created = new Date();

    const FONT = 'Segoe UI';
    const fill = argb => ({ type: 'pattern', pattern: 'solid', fgColor: { argb } });
    const thin = { style: 'thin', color: { argb: 'FFDDE1EA' } };
    const BORDER = { top: thin, left: thin, bottom: thin, right: thin };
    const C = { navy: 'FF1E1B4B', head: 'FFE8E5FF', headText: 'FF3B2F99', inc: 'FF047857', exp: 'FFBE123C', plan: 'FFB45309', debt: 'FF5B3FD6', total: 'FFFFF4D6' };
    const cur = t('cur');
    const used = new Set();

    const sheetName = name => {
        const base = (String(name || 'Sheet').replace(/[\[\]*?/\\:]/g, ' ').trim() || 'Sheet').slice(0, 28);
        let n = base, i = 2;
        while (used.has(n.toLowerCase())) n = `${base.slice(0, 26)} ${i++}`;
        used.add(n.toLowerCase());
        return n;
    };
    const setMoney = (cell, v, color) => {
        cell.value = v;
        cell.numFmt = Number.isInteger(v) ? `#,##0 "${cur}"` : `#,##0.00 "${cur}"`;
        cell.alignment = { horizontal: 'right' };
        cell.font = { name: FONT, size: 10, bold: !!color, color: color ? { argb: color } : undefined };
    };
    const setDate = (cell, s) => {
        const p = dateParts(s);
        if (p && p.d) {
            cell.value = new Date(Date.UTC(p.y, p.m - 1, p.d));
            cell.numFmt = 'dd.mm.yyyy';
        } else {
            cell.value = t('noDate');
        }
        cell.alignment = { horizontal: 'center' };
    };
    const title = (ws, text, cols) => {
        ws.mergeCells(1, 1, 1, cols);
        const c = ws.getCell(1, 1);
        c.value = text;
        c.font = { name: FONT, size: 14, bold: true, color: { argb: 'FFFFFFFF' } };
        c.fill = fill(C.navy);
        c.alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getRow(1).height = 32;
        ws.mergeCells(2, 1, 2, cols);
        const s = ws.getCell(2, 1);
        s.value = `${t('xlGenerated')}: ${fmtDate(todayISO())}`;
        s.font = { name: FONT, size: 9, italic: true, color: { argb: 'FF6B7280' } };
        s.alignment = { horizontal: 'center' };
    };
    const header = (ws, r, labels) => {
        const row = ws.getRow(r);
        labels.forEach((l, i) => {
            const c = row.getCell(i + 1);
            c.value = l;
            c.font = { name: FONT, size: 10, bold: true, color: { argb: C.headText } };
            c.fill = fill(C.head);
            c.border = BORDER;
            c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
        });
        row.height = 24;
    };
    const borderRow = (ws, r, cols, totalRow) => {
        for (let i = 1; i <= cols; i++) {
            const c = ws.getRow(r).getCell(i);
            c.border = BORDER;
            if (totalRow) {
                c.fill = fill(C.total);
                c.font = { ...(c.font || {}), name: FONT, bold: true };
            } else if (!c.font) {
                c.font = { name: FONT, size: 10 };
            }
        }
    };

    // 1. Summary
    const ws = wb.addWorksheet(sheetName(t('xlSummary')));
    title(ws, t('xlReport'), 7);
    header(ws, 4, [t('person'), t('totalIncome'), t('spent'), t('planned'), t('totalExpenses'), t('balance'), t('count')]);
    let r = 5;
    const grand = { income: 0, spent: 0, planned: 0, count: 0 };
    state.people.forEach(p => {
        const s = txTotals(personTx(p));
        const row = ws.getRow(r);
        row.getCell(1).value = p.name;
        row.getCell(1).font = { name: FONT, size: 10, bold: true };
        setMoney(row.getCell(2), s.income, C.inc);
        setMoney(row.getCell(3), s.spent, C.exp);
        setMoney(row.getCell(4), s.planned, C.plan);
        setMoney(row.getCell(5), s.expense);
        setMoney(row.getCell(6), s.net, s.net < 0 ? C.exp : 'FF111827');
        row.getCell(7).value = s.count;
        borderRow(ws, r, 7);
        grand.income += s.income; grand.spent += s.spent; grand.planned += s.planned; grand.count += s.count;
        r++;
    });
    const gRow = ws.getRow(r);
    gRow.getCell(1).value = t('total');
    setMoney(gRow.getCell(2), grand.income);
    setMoney(gRow.getCell(3), grand.spent);
    setMoney(gRow.getCell(4), grand.planned);
    setMoney(gRow.getCell(5), grand.spent + grand.planned);
    setMoney(gRow.getCell(6), grand.income - grand.spent - grand.planned);
    gRow.getCell(7).value = grand.count;
    borderRow(ws, r, 7, true);

    r += 3;
    header(ws, r, [t('debtor'), t('originalDebt'), t('repaid'), t('remaining'), t('status'), t('lastPayment'), t('phone')]);
    r++;
    const dTot = { lent: 0, repaid: 0, remaining: 0 };
    state.debtors.forEach(d => {
        const s = debtorStats(d);
        const row = ws.getRow(r);
        row.getCell(1).value = d.name;
        row.getCell(1).font = { name: FONT, size: 10, bold: true };
        setMoney(row.getCell(2), s.lent, C.debt);
        setMoney(row.getCell(3), s.repaid, C.inc);
        setMoney(row.getCell(4), s.remaining, s.remaining > 0 ? C.exp : C.inc);
        row.getCell(5).value = s.paid ? t('paidOff') : t('active');
        row.getCell(5).alignment = { horizontal: 'center' };
        if (s.lastPayment === null) row.getCell(6).value = t('never');
        else setDate(row.getCell(6), s.lastPayment);
        row.getCell(7).value = d.phone || '';
        borderRow(ws, r, 7);
        dTot.lent += s.lent; dTot.repaid += s.repaid; dTot.remaining += s.remaining;
        r++;
    });
    const dRow = ws.getRow(r);
    dRow.getCell(1).value = t('total');
    setMoney(dRow.getCell(2), dTot.lent);
    setMoney(dRow.getCell(3), dTot.repaid);
    setMoney(dRow.getCell(4), dTot.remaining);
    borderRow(ws, r, 7, true);
    ws.columns = [{ width: 26 }, { width: 20 }, { width: 18 }, { width: 18 }, { width: 20 }, { width: 18 }, { width: 16 }];

    // 2. One sheet per person: transactions + monthly summary
    state.people.forEach(p => {
        const sh = wb.addWorksheet(sheetName(p.name));
        title(sh, `${p.name} — ${t('tabTransactions')}`, 6);
        header(sh, 4, [t('date'), t('type'), t('description'), t('status'), t('amount'), t('note')]);
        let row = 5;
        const txs = personTx(p).sort((a, b) => (a.date || '').localeCompare(b.date || ''));
        txs.forEach(x => {
            const rr = sh.getRow(row);
            const isIncome = x.type === 'income';
            const planned = !isIncome && x.status === 'planned';
            setDate(rr.getCell(1), x.date);
            rr.getCell(2).value = isIncome ? t('income') : t('expense');
            rr.getCell(2).font = { name: FONT, size: 10, bold: true, color: { argb: isIncome ? C.inc : C.exp } };
            rr.getCell(3).value = x.name;
            rr.getCell(4).value = isIncome ? '—' : (planned ? t('statusPlanned') : t('statusSpent'));
            rr.getCell(4).alignment = { horizontal: 'center' };
            setMoney(rr.getCell(5), x.price, isIncome ? C.inc : planned ? C.plan : C.exp);
            rr.getCell(6).value = x.note || '';
            borderRow(sh, row, 6);
            row++;
        });
        const s = txTotals(txs);
        [[t('totalIncome'), s.income], [t('spent'), s.spent], [t('planned'), s.planned], [t('balance'), s.net]].forEach(([label, v]) => {
            const rr = sh.getRow(row);
            sh.mergeCells(row, 1, row, 4);
            rr.getCell(1).value = label;
            rr.getCell(1).alignment = { horizontal: 'right' };
            setMoney(rr.getCell(5), v);
            borderRow(sh, row, 6, true);
            row++;
        });

        row += 2;
        header(sh, row, [t('monthly'), t('income'), t('spent'), t('planned'), t('balance'), t('count')]);
        row++;
        financeReport(txs, 'month').forEach(m => {
            const rr = sh.getRow(row);
            rr.getCell(1).value = fmtPeriod(m.key, 'month');
            setMoney(rr.getCell(2), m.income, C.inc);
            setMoney(rr.getCell(3), m.spent, C.exp);
            setMoney(rr.getCell(4), m.planned, C.plan);
            setMoney(rr.getCell(5), m.income - m.spent - m.planned);
            rr.getCell(6).value = m.count;
            borderRow(sh, row, 6);
            row++;
        });
        sh.columns = [{ width: 18 }, { width: 16 }, { width: 32 }, { width: 16 }, { width: 20 }, { width: 30 }];
    });

    // 3. Debt history
    const dl = wb.addWorksheet(sheetName(t('xlLedger')));
    title(dl, t('xlLedger'), 6);
    header(dl, 4, [t('debtor'), t('date'), t('type'), t('amount'), t('balanceAfter'), t('note')]);
    let lr = 5;
    state.debtors.forEach(d => {
        debtorLedger(d).reverse().forEach(e => {
            const rr = dl.getRow(lr);
            const isDebt = e.kind === 'debt';
            rr.getCell(1).value = d.name;
            setDate(rr.getCell(2), e.date);
            rr.getCell(3).value = isDebt ? t('debtEntry') : t('repayment');
            rr.getCell(3).font = { name: FONT, size: 10, bold: true, color: { argb: isDebt ? C.debt : C.inc } };
            setMoney(rr.getCell(4), e.amount, isDebt ? C.debt : C.inc);
            setMoney(rr.getCell(5), Math.max(0, e.balance));
            rr.getCell(6).value = e.note || '';
            borderRow(dl, lr, 6);
            lr++;
        });
    });
    dl.columns = [{ width: 26 }, { width: 16 }, { width: 16 }, { width: 20 }, { width: 20 }, { width: 32 }];

    const buffer = await wb.xlsx.writeBuffer();
    downloadBlob(new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), `FinanceTracker_${todayISO()}.xlsx`);
}

/* =========================================================================
   Action dispatch
   ========================================================================= */
const actions = {
    nav: ({ to }) => go(to),
    syncNow: () => { if (typeof syncNow === 'function') syncNow(); },

    focusLogin: () => {
        session.mode = 'login';
        render();
        const input = $('#authEmail');
        if (input) input.focus();
    },
    authMode: ({ mode }) => setSession({ mode, error: '', notice: '' }),
    loginGoogle: () => runAuth(() => cloudSignInGoogle()),
    resetPassword: () => {
        const email = ($('#authEmail') && $('#authEmail').value.trim()) || '';
        if (!email) return setSession({ error: t('enterEmailFirst'), notice: '' });
        session.email = email;
        runAuth(async () => {
            await cloudResetPassword(email);
            setSession({ busy: false, notice: t('resetSent', { email }) });
        });
    },
    verifyResend: () => runAuth(async () => {
        await cloudResendVerification();
        setSession({ busy: false, notice: t('verifySent') });
    }),
    verifyCheck: () => runAuth(async () => {
        const user = await cloudReloadUser();
        if (user && user.emailVerified) {
            session.busy = false;
            await onAuthChange(user);
        } else {
            setSession({ busy: false, error: t('verifyStill') });
        }
    }),
    toggleAccountMenu: () => {
        const menu = $('#accountMenu');
        if (menu) menu.hidden = !menu.hidden;
    },
    logout: async () => {
        if (window.APP_AUTH) {
            if (typeof syncForget === 'function') syncForget();
            store.set(LOGIN_KEY, '');
            clearData();
            setSession({ status: 'out', error: '', busy: false });
            toast(t('loggedOut'));
            return;
        }
        await cloudSignOut().catch(e => console.error(e));
        setSession({ mode: 'login', error: '', notice: '', busy: false });
        toast(t('loggedOut'));
    },

    seg: ({ name, value }) => {
        state.ui[name] = value;
        if (name === 'reportsScope') state.ui.reportsTarget = 'all';
        render();
    },

    toggleLangMenu: () => {
        const menu = $('#langMenu');
        if (menu) menu.hidden = !menu.hidden;
    },

    setLang: ({ lang }) => {
        if (!I18N[lang]) return;
        state.lang = lang;
        store.set(KEYS.lang, lang);
        render();
    },

    toggleTheme: () => actions.setTheme({ theme: state.theme === 'dark' ? 'light' : 'dark' }),

    setTheme: ({ theme }) => {
        state.theme = theme;
        store.set(KEYS.theme, theme);
        render();
    },

    addPerson: () => personForm(null),
    renamePerson: () => personForm(findPerson(state.route.id)),

    deletePerson: () => {
        const p = findPerson(state.route.id);
        if (!p) return;
        confirmDialog({
            title: t('deletePerson'), message: t('deletePersonMsg', { name: p.name }),
            onConfirm: () => {
                snapshot('delete');
                markDeleted(p.id, ...p.incomes.map(x => x.id), ...p.expenses.map(x => x.id));
                state.people = state.people.filter(x => x.id !== p.id);
                persist();
                go('people');
                toast(t('toastDeleted'));
            }
        });
    },

    addTx: ({ type }) => {
        const p = findPerson(state.route.id);
        if (p) txForm(p, type, null);
    },

    editTx: ({ type, id }) => {
        const p = findPerson(state.route.id);
        if (!p) return;
        const item = (type === 'income' ? p.incomes : p.expenses).find(x => x.id === id);
        if (item) txForm(p, type, item);
    },

    deleteTx: ({ type, id }) => {
        const p = findPerson(state.route.id);
        if (!p) return;
        const list = type === 'income' ? p.incomes : p.expenses;
        const item = list.find(x => x.id === id);
        if (!item) return;
        confirmDialog({
            title: t('deleteTx'), message: t('deleteTxMsg', { name: item.name, amount: money(item.price) }),
            onConfirm: () => {
                markDeleted(id);
                if (type === 'income') p.incomes = p.incomes.filter(x => x.id !== id);
                else p.expenses = p.expenses.filter(x => x.id !== id);
                persist();
                render();
                toast(t('toastDeleted'));
            }
        });
    },

    drill: ({ pid, period, key }) => {
        const filter = key ? `${period[0]}:${key}` : 'none';
        if (state.route.view === 'people' && state.route.id === pid) {
            Object.assign(state.ui, { personTab: 'transactions', txPeriod: filter, txType: 'all', txQuery: '' });
            render();
        } else {
            state.pendingDrill = filter;
            go('people/' + pid);
        }
    },

    clearTxFilter: () => {
        state.ui.txPeriod = 'all';
        render();
    },

    addDebtor: () => debtorForm(null),
    editDebtor: () => debtorForm(findDebtor(state.route.id)),

    deleteDebtor: () => {
        const d = findDebtor(state.route.id);
        if (!d) return;
        confirmDialog({
            title: t('deleteDebtor'), message: t('deleteDebtorMsg', { name: d.name }),
            onConfirm: () => {
                snapshot('delete');
                markDeleted(d.id, ...d.loans.map(x => x.id), ...d.payments.map(x => x.id));
                state.debtors = state.debtors.filter(x => x.id !== d.id);
                persist();
                go('debts');
                toast(t('toastDeleted'));
            }
        });
    },

    addLoan: () => {
        const d = findDebtor(state.route.id);
        if (d) loanForm(d, null);
    },

    editLoan: ({ id }) => {
        const d = findDebtor(state.route.id);
        const loan = d && d.loans.find(x => x.id === id);
        if (loan) loanForm(d, loan);
    },

    addPayment: () => {
        const d = findDebtor(state.route.id);
        if (d) paymentForm(d, null);
    },

    editPayment: ({ id }) => {
        const d = findDebtor(state.route.id);
        const payment = d && d.payments.find(x => x.id === id);
        if (payment) paymentForm(d, payment);
    },

    deleteEntry: ({ kind, id }) => {
        const d = findDebtor(state.route.id);
        if (!d) return;
        const list = kind === 'debt' ? d.loans : d.payments;
        const entry = list.find(x => x.id === id);
        if (!entry) return;
        if (kind === 'debt') {
            const s = debtorStats(d);
            if (s.lent - entry.amount + 0.005 < s.repaid) return toast(t('loanBelowRepaid', { amount: money(s.repaid) }), 'error');
        }
        confirmDialog({
            title: t('deleteEntry'),
            message: t('deleteEntryMsg', { type: kind === 'debt' ? t('debtEntry') : t('repayment'), amount: money(entry.amount) }),
            onConfirm: () => {
                markDeleted(id);
                if (kind === 'debt') d.loans = d.loans.filter(x => x.id !== id);
                else d.payments = d.payments.filter(x => x.id !== id);
                persist();
                render();
                toast(t('toastDeleted'));
            }
        });
    },

    downloadBackup: () => downloadBackup(),
    sendBackup: () => sendBackup(),
    installApp: () => installApp(),
    openInstall: () => openInstall(),
    dismissInstall: () => {
        store.set(KEYS.installHidden, '1');
        render();
    },
    restoreFile: () => $('#restoreInput').click(),

    restoreBackup: ({ idx }) => {
        const b = loadBackups()[+idx];
        if (!b || !Array.isArray(b.people)) return toast(t('importBad'), 'error');
        const at = new Date(b.at);
        const when = `${fmtDate(b.day)} ${isNaN(at) ? '' : `${pad(at.getHours())}:${pad(at.getMinutes())}`}`;
        confirmDialog({
            title: t('restore'), message: t('restoreMsg', { d: when }), confirmLabel: t('restore'), tone: 'accent', ic: 'fa-clock-rotate-left',
            onConfirm: () => {
                snapshot('restore');
                applyData(b.people, Array.isArray(b.debtors) ? b.debtors : [], state.deleted);
                render();
                toast(t('restoreDone'));
            }
        });
    },

    exportExcel: () => exportExcel()
};

/* =========================================================================
   Global events & start-up
   ========================================================================= */
document.addEventListener('click', e => {
    if (!e.target.closest('.lang-wrap')) {
        const menu = $('#langMenu');
        if (menu) menu.hidden = true;
    }
    if (!e.target.closest('.account-wrap')) {
        const menu = $('#accountMenu');
        if (menu) menu.hidden = true;
    }
    if (e.target.closest('#modalRoot')) return;
    const el = e.target.closest('[data-action]');
    if (!el || el.disabled) return;
    const fn = actions[el.dataset.action];
    if (fn) {
        e.preventDefault();
        fn(el.dataset, el);
    }
});

document.addEventListener('submit', e => {
    if (e.target.id !== 'authForm') return;
    e.preventDefault();
    const email = e.target.email.value.trim();
    const password = e.target.password.value;
    session.email = email;
    if (!email) return setSession({ error: t(window.APP_AUTH ? 'errLogin' : 'errBadEmail'), notice: '' });
    if (!window.APP_AUTH && password.length < 6) return setSession({ error: t('errWeakPassword'), notice: '' });
    if (window.APP_AUTH) {
        if (!password) return setSession({ error: t('errLogin') });
        setSession({ busy: true, error: '' });
        return localPasswordLogin(email, password).catch(err => { console.error(err); setSession({ busy: false, error: t('errGeneric') }); });
    }
    if (session.mode === 'signup') return runAuth(() => cloudSignUp(email, password));
    runAuth(() => passwordLogin(email, password));
});

document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
        closeModal();
        const menu = $('#langMenu');
        if (menu) menu.hidden = true;
    }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role="button"][data-action]')) {
        e.preventDefault();
        e.target.click();
    }
});

document.addEventListener('input', e => {
    const key = e.target.dataset && e.target.dataset.input;
    if (!key) return;
    state.ui[key] = e.target.value;
    renderPartial(key);
});

document.addEventListener('change', e => {
    if (e.target.id === 'restoreInput') {
        const file = e.target.files && e.target.files[0];
        if (file) handleRestoreFile(file);
        e.target.value = '';
        return;
    }
    const key = e.target.dataset && e.target.dataset.change;
    if (!key) return;
    state.ui[key] = e.target.value;
    render();
});

window.addEventListener('hashchange', () => {
    const prev = state.route;
    state.route = parseRoute();
    if (prev.view !== state.route.view || prev.id !== state.route.id) resetDetailUi();
    if (state.pendingDrill) {
        Object.assign(state.ui, { personTab: 'transactions', txPeriod: state.pendingDrill });
        state.pendingDrill = null;
    }
    closeModal();
    render();
    window.scrollTo(0, 0);
});

// Keep several open tabs in sync so one tab never overwrites another's changes
window.addEventListener('storage', e => {
    if (session.status !== 'local' && session.status !== 'in') return;
    if (e.key !== dk('people') && e.key !== dk('debtors')) return;
    const people = readJSON(dk('people')).value;
    const debtors = readJSON(dk('debtors')).value;
    if (Array.isArray(people)) state.people = people.map(normalizePerson);
    if (Array.isArray(debtors)) state.debtors = debtors.map(normalizeDebtor);
    if (!modalState) render();
});

document.addEventListener('DOMContentLoaded', () => {
    loadPrefs();
    // With sign-in set up, nothing is shown until an account is open
    if (window.APP_AUTH && Array.isArray(window.APP_AUTH.accounts) && window.APP_AUTH.accounts.length) {
        const syncLogin = typeof syncNeedsLogin === 'function' && syncNeedsLogin();
        session.status = hasValidLogin() && !bundlePending() && !syncLogin ? 'in' : 'out';
        if (session.status === 'in') loadData();
    } else if (typeof cloudInit === 'function' && cloudInit(onAuthChange)) session.status = 'loading';
    else loadData();
    // Ask the browser not to evict this site's storage
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    if ('serviceWorker' in navigator && window.isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => {});
    state.route = parseRoute();
    render();
});
