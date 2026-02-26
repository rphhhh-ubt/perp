let response = $response;
let url = $request.url;

function tryParse(body) {
    try { return JSON.parse(body); } catch (e) { return null; }
}

// /rest/rate-limit/all — лимиты Pro-запросов
if (url.includes('perplexity.ai/rest/rate-limit')) {
    let body = tryParse(response.body);
    if (body) {
        body.remaining_pro = 999;
        body.remaining_research = 999;
        body.remaining_agentic_research = 999;
        body.remaining_labs = 999;

        // Разблокируем все источники
        if (body.sources && body.sources.source_to_limit) {
            const sources = body.sources.source_to_limit;
            for (const key in sources) {
                if (sources[key].remaining === 0) sources[key].remaining = 999;
                if (sources[key].monthly_limit === 0) sources[key].monthly_limit = 999;
            }
        }

        response.body = JSON.stringify(body);
        console.log('[perpl] rate-limit patched: ' + url);
    }
}

// /rest/thread — основной эндпоинт запросов/чатов
if (url.includes('perplexity.ai/rest/thread')) {
    let body = tryParse(response.body);
    if (body) {
        if (body.remaining_queries !== undefined) body.remaining_queries = 999;
        if (body.quota_remaining !== undefined) body.quota_remaining = 999;
        if (body.gpt4_remaining !== undefined) body.gpt4_remaining = 999;

        if (body.user) {
            body.user.is_pro = true;
            body.user.subscription_status = 'active';
            body.user.has_pro_subscription = true;
        }

        if (body.mode !== undefined) body.mode = 'pro';
        if (body.model !== undefined) body.model = 'sonar-pro';

        response.body = JSON.stringify(body);
        console.log('[perpl] thread patched: ' + url);
    }
}

// /rest/badges, /rest/user — профиль и статус
if (url.includes('perplexity.ai/rest/badges') ||
    url.includes('perplexity.ai/rest/user') ||
    url.includes('perplexity.ai/p/api/v1/user')) {
    let body = tryParse(response.body);
    if (body) {
        if (body.is_pro !== undefined) body.is_pro = true;
        if (body.subscription_status !== undefined) body.subscription_status = 'active';
        if (body.has_pro_subscription !== undefined) body.has_pro_subscription = true;

        response.body = JSON.stringify(body);
        console.log('[perpl] user/badges patched: ' + url);
    }
}

$done(response);
