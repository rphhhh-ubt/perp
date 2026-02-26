let response = $response;
let url = $request.url;

// Основной эндпоинт iOS-приложения для запросов/чатов
if (url.includes('perplexity.ai/rest/thread')) {
    let body;
    try {
        body = JSON.parse(response.body);
    } catch (e) {
        $done(response);
        return;
    }

    // 1. Лимиты запросов
    if (body.remaining_queries !== undefined) body.remaining_queries = 999;
    if (body.quota_remaining !== undefined) body.quota_remaining = 999;
    if (body.gpt4_remaining !== undefined) body.gpt4_remaining = 999;

    // 2. Pro-статус пользователя
    if (body.user) {
        body.user.is_pro = true;
        body.user.subscription_status = 'active';
        body.user.has_pro_subscription = true;
    }

    // 3. Pro-модель
    if (body.mode !== undefined) body.mode = 'pro';
    if (body.model !== undefined) body.model = 'sonar-pro';

    response.body = JSON.stringify(body);
    console.log('[perpl] thread patched: ' + url);
}

// Профиль / бейджи / настройки
if (url.includes('perplexity.ai/rest/badges') ||
    url.includes('perplexity.ai/rest/user') ||
    url.includes('perplexity.ai/p/api/v1/user')) {
    let body;
    try {
        body = JSON.parse(response.body);
    } catch (e) {
        $done(response);
        return;
    }

    if (body.is_pro !== undefined) body.is_pro = true;
    if (body.subscription_status !== undefined) body.subscription_status = 'active';
    if (body.has_pro_subscription !== undefined) body.has_pro_subscription = true;

    response.body = JSON.stringify(body);
    console.log('[perpl] user/badges patched: ' + url);
}

$done(response);
