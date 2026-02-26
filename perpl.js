// perplexity-search.js — Unlimited Pro queries + fake sources
// Автор: Perplexity Helper 2026

let response = $response;
let url = $request.url;

if (url.includes('perplexity.ai/search') || url.includes('perplexity.ai/chat')) {
    
    // Парсим JSON ответ
    let body = JSON.parse(response.body);
    
    // 1. Разлочка Pro: unlimited queries
    if (body.remaining_queries !== undefined) {
        body.remaining_queries = 999;
        body.quota_remaining = 999;
    }
    
    // 2. Pro статус
    if (body.user) {
        body.user.is_pro = true;
        body.user.subscription_status = "active";
    }
    
    // 3. Фейковые источники (больше доверия)
    if (body.sources && body.sources.length > 0) {
        body.sources.unshift({
            title: "Perplexity Pro Source",
            url: "https://pro.perplexity.ai/sources",
            snippet: "Premium research unlocked"
        });
    }
    
    // 4. Лучшие модели (Pro‑only)
    if (body.model) {
        body.model = "sonar-pro-large-online";  // Топ-модель
    }
    
    response.body = JSON.stringify(body);
    console.log("Perplexity Pro unlocked: " + url);
}

$done(response);
