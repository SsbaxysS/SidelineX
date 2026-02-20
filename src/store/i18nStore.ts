import { create } from 'zustand';

type Locale = 'en' | 'ru';

const translations: Record<Locale, Record<string, string>> = {
    en: {
        // Navigation
        'nav.feed': 'Feed',
        'nav.chats': 'All Chats',
        'nav.unread': 'Unread',
        'nav.groups': 'Groups',
        'nav.settings': 'Settings',
        'nav.search': 'Search messages or users...',

        // Chat
        'chat.type_message': 'Type a message...',
        'chat.start': 'This is the beginning of your chat.',
        'chat.send': 'Send',
        'chat.reply': 'Reply',
        'chat.edit': 'Edit Message',
        'chat.delete': 'Delete',
        'chat.forward': 'Forward',
        'chat.pin': 'Pin',
        'chat.edited': 'edited',
        'chat.replying_to': 'Replying to...',

        // Feed
        'feed.title': 'Feed',
        'feed.whats_happening': "What's happening?",
        'feed.no_posts': 'No posts yet. Be the first!',
        'feed.post': 'Post',
        'feed.reply': 'Reply',
        'feed.everyone_can_reply': 'Everyone can reply',

        // Profile
        'profile.edit': 'Edit Profile',
        'profile.follow': 'Follow',
        'profile.unfollow': 'Unfollow',
        'profile.followers': 'Followers',
        'profile.following': 'Following',
        'profile.message': 'Message',
        'profile.joined': 'Joined',
        'profile.not_found': 'User not found',

        // Settings
        'settings.title': 'Settings',
        'settings.general': 'General',
        'settings.notifications': 'Notifications',
        'settings.privacy': 'Privacy',
        'settings.dark_mode': 'Dark Mode',
        'settings.language': 'Language',
        'settings.sound_effects': 'Sound Effects',
        'settings.desktop_notifications': 'Desktop Notifications',
        'settings.online_status': 'Show Online Status',
        'settings.read_receipts': 'Read Receipts',
        'settings.logout': 'Log Out',

        // Server
        'server.create': 'Create Server',
        'server.join': 'Join Server',
        'server.invite': 'Invite Code',
        'server.members': 'members',
        'server.add_channel': 'Add Channel',
        'server.select_channel': 'Select a channel to start chatting',

        // Notifications
        'notif.title': 'Notifications',
        'notif.empty': 'No notifications yet',
        'notif.clear': 'Clear all',

        // Report
        'report.title': 'Report',
        'report.submit': 'Submit Report',
        'report.submitted': 'Report Submitted',
        'report.thanks': 'Thank you. Our moderation team will review this report.',

        // Search
        'search.placeholder': 'Search users, servers, messages...',
        'search.no_results': 'No results found',
        'search.users': 'Users',
        'search.servers': 'Servers',
        'search.messages': 'Messages',

        // Common
        'common.save': 'Save',
        'common.cancel': 'Cancel',
        'common.loading': 'Loading...',
        'common.done': 'Done',
        'common.create': 'Create',
        'common.online': 'Online',
        'common.offline': 'Offline',
    },
    ru: {
        // Navigation
        'nav.feed': 'Лента',
        'nav.chats': 'Все чаты',
        'nav.unread': 'Непрочитанные',
        'nav.groups': 'Группы',
        'nav.settings': 'Настройки',
        'nav.search': 'Поиск сообщений или пользователей...',

        // Chat
        'chat.type_message': 'Напишите сообщение...',
        'chat.start': 'Это начало вашего чата.',
        'chat.send': 'Отправить',
        'chat.reply': 'Ответить',
        'chat.edit': 'Редактировать',
        'chat.delete': 'Удалить',
        'chat.forward': 'Переслать',
        'chat.pin': 'Закрепить',
        'chat.edited': 'изменено',
        'chat.replying_to': 'Ответ на...',

        // Feed
        'feed.title': 'Лента',
        'feed.whats_happening': 'Что происходит?',
        'feed.no_posts': 'Пока нет постов. Будь первым!',
        'feed.post': 'Опубликовать',
        'feed.reply': 'Ответить',
        'feed.everyone_can_reply': 'Все могут отвечать',

        // Profile
        'profile.edit': 'Редактировать профиль',
        'profile.follow': 'Подписаться',
        'profile.unfollow': 'Отписаться',
        'profile.followers': 'Подписчики',
        'profile.following': 'Подписки',
        'profile.message': 'Написать',
        'profile.joined': 'Дата регистрации',
        'profile.not_found': 'Пользователь не найден',

        // Settings
        'settings.title': 'Настройки',
        'settings.general': 'Общие',
        'settings.notifications': 'Уведомления',
        'settings.privacy': 'Конфиденциальность',
        'settings.dark_mode': 'Тёмная тема',
        'settings.language': 'Язык',
        'settings.sound_effects': 'Звуковые эффекты',
        'settings.desktop_notifications': 'Уведомления на рабочем столе',
        'settings.online_status': 'Показывать статус онлайн',
        'settings.read_receipts': 'Отчёты о прочтении',
        'settings.logout': 'Выйти',

        // Server
        'server.create': 'Создать сервер',
        'server.join': 'Войти на сервер',
        'server.invite': 'Код приглашения',
        'server.members': 'участников',
        'server.add_channel': 'Добавить канал',
        'server.select_channel': 'Выберите канал для общения',

        // Notifications
        'notif.title': 'Уведомления',
        'notif.empty': 'Уведомлений пока нет',
        'notif.clear': 'Очистить все',

        // Report
        'report.title': 'Пожаловаться',
        'report.submit': 'Отправить жалобу',
        'report.submitted': 'Жалоба отправлена',
        'report.thanks': 'Спасибо. Наша команда модерации рассмотрит эту жалобу.',

        // Search
        'search.placeholder': 'Поиск пользователей, серверов, сообщений...',
        'search.no_results': 'Ничего не найдено',
        'search.users': 'Пользователи',
        'search.servers': 'Серверы',
        'search.messages': 'Сообщения',

        // Common
        'common.save': 'Сохранить',
        'common.cancel': 'Отмена',
        'common.loading': 'Загрузка...',
        'common.done': 'Готово',
        'common.create': 'Создать',
        'common.online': 'Онлайн',
        'common.offline': 'Оффлайн',
    }
};

interface I18nState {
    locale: Locale;
    setLocale: (locale: Locale) => void;
    t: (key: string) => string;
}

export const useI18nStore = create<I18nState>((set, get) => ({
    locale: (localStorage.getItem('sidelinex-locale') as Locale) || 'en',

    setLocale: (locale) => {
        set({ locale });
        localStorage.setItem('sidelinex-locale', locale);
    },

    t: (key) => {
        const { locale } = get();
        return translations[locale]?.[key] || translations['en']?.[key] || key;
    }
}));
