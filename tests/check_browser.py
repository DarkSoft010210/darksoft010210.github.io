"""Check the gallery without sending a proposal or using a personal browser profile."""

from contextlib import contextmanager, nullcontext
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
import sys
import threading
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

DOCS = Path(__file__).resolve().parents[1] / "docs"
LIVE = "https://darksoft010210.github.io/"
WIDTHS = (1366, 390, 320, 768, 900, 1024)


class GalleryHandler(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, ".mjs": "text/javascript"}

    def log_message(self, *args):
        pass


@contextmanager
def local_site():
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(GalleryHandler, directory=str(DOCS))) as site:
        thread = threading.Thread(target=site.serve_forever, daemon=True)
        thread.start()
        try:
            yield f"http://127.0.0.1:{site.server_port}/"
        finally:
            site.shutdown()
            thread.join(5)


def layout(page):
    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
    assert not page.evaluate("""Array.from(document.querySelectorAll('dialog[open],.basket:not([hidden]),.tools'))
        .some(el=>el.clientWidth+1<el.scrollWidth)""")
    assert "undefined" not in page.inner_text("body")


def overview(page, base):
    assert page.locator("article").count() == 13
    page.evaluate("document.fonts.ready")
    page.evaluate("Promise.all(Array.from(document.images).map(i=>{i.loading='eager';return i.decode()}))")
    assert page.locator("article img").count() == 13
    layout(page)
    for phrase, target in [
        ("Нужен телеграм-бот для магазина с оплатой", "coffee"),
        ("support bot for Discord", "discord"),
        ("Сравнение двух прайсов", "pricebook"),
        ("Сравнение вебхуков", "webhooks"),
    ]:
        page.fill("#query", phrase)
        assert page.locator("article").count() == 1
        assert page.locator("article").get_attribute("data-id") == target
        assert page.url == base
    page.fill("#query", "кАтАлОг")
    assert page.locator("article").count() == 1
    assert page.url == base
    page.click("[data-key=bots]")
    assert page.is_visible("#none")
    page.click("#reset")
    page.click("[data-id=lighting] .choose")
    page.click("[data-key=automation]")
    page.click("[data-id=intake] .choose")
    page.click("#lang")
    assert page.inner_text("#chosen") == "Selected · 2"
    assert page.locator("#tabs [aria-pressed=true]").inner_text() == "Automation"
    layout(page)
    page.click("#copy")
    page.wait_for_selector("#toast:not(:empty)")
    share = page.evaluate("window.copiedURL")
    assert share == base + "?lang=en&pick=lighting,intake"
    page.click("#preview")
    assert page.url == share
    assert page.locator("article").count() == 2
    assert page.locator("article h2").first.inner_text() == "Lighting catalogue"
    assert page.locator(".choose:visible").count() == 0
    layout(page)
    page.locator(".walk").first.focus()
    page.keyboard.press("Enter")
    assert page.inner_text("#name") == "Lighting catalogue"
    assert "42,500" in page.inner_text("#detail")
    assert "work=lighting" in page.url
    page.click(".copy-one")
    assert page.evaluate("window.copiedURL") == LIVE + "lighting-catalog-xlsx/?list=T01:2,P02:1"
    layout(page)
    page.keyboard.press("Escape")
    page.wait_for_selector("#detail", state="hidden")
    assert page.url == share and page.locator(".walk").first.evaluate("b=>b===document.activeElement")
    page.click("#show-all")
    assert page.locator("article").count() == 13
    page.click("#clear")
    assert page.is_hidden("#basket")
    page.click("#bio")
    page.click("summary")
    assert len(page.locator("dt").all()) == 8
    assert "pyTelegramBotAPI" in page.inner_text("dd:nth-of-type(2)")
    assert "terms" in page.inner_text("#detail")
    assert page.locator("#detail .actions a").last.get_attribute("href").endswith("developer-program.yml")
    layout(page)
    page.click("#exit")
    page.wait_for_selector("#detail", state="hidden")
    page.goto(share)
    page.wait_for_selector("#show-all")
    assert page.locator("article").count() == 2 and page.is_hidden("#basket")
    page.click("#lang")
    assert page.inner_text("#title") == "Подборка работ"
    layout(page)


def check_transfers(page, base):
    page.goto(base + "?pick=support,inbox")
    page.wait_for_selector("[data-id=support] .walk")
    assert page.locator("article").count() == 2
    for lang in ("ru", "en"):
        if lang == "en":
            page.click("#lang")
        for key in ("support", "inbox"):
            page.click(f"[data-id={key}] .walk")
            page.wait_for_selector("#detail[open] .transfer")
            link = page.locator("#detail .transfer")
            if key == "support":
                assert link.get_attribute("href") == LIVE + "telegram-lead-monitor-crm/?request=4"
                assert ("Для очереди" if lang == "ru" else "Queue ticket") in page.inner_text("#detail")
            else:
                prefix = "lang=en&" if lang == "en" else ""
                assert link.get_attribute("href") == LIVE + "ai-rag-telegram-assistant/?" + prefix + "topic=problem"
                assert "Из поддержки" in page.inner_text("#detail")
            link.focus()
            layout(page)
            page.keyboard.press("Escape")
            page.wait_for_selector("#detail", state="hidden")
            assert page.locator(f"[data-id={key}] .walk").evaluate("b=>b===document.activeElement")
    page.click("#lang")


def check_programs(page, base):
    source = "nav [data-programs]" if page.is_visible("nav [data-programs]") else "footer [data-programs]"
    page.click(source)
    for language, name in (("ru", "programs.html"), ("en", "programs-en.html")):
        page.wait_for_url(base + name)
        assert page.locator("html").get_attribute("lang") == language
        assert page.locator("article").count() == 3 and not page.locator("form").count()
        assert page.locator("#proposal .solid").get_attribute("href") == (
            "https://github.com/DarkSoft010210/DarkSoft010210/issues/new?template=developer-program.yml"
        )
        assert page.locator(".example a").count() == 7
        comparer = page.locator('article:has(.intake) a[href*="/deliverydiff/"]')
        assert comparer.is_visible()
        assert comparer.get_attribute("href") == LIVE + "deliverydiff/" + ("?lang=en" if language == "en" else "")
        page.click(".samples summary")
        for side in ("before", "after"):
            name = "mobile-" + side + ".csv"
            with page.expect_download() as downloaded:
                page.click(f'.samples a[download][href="{name}"]')
            assert downloaded.value.suggested_filename == name
            data = downloaded.value.path().read_text(encoding="utf-8-sig")
            assert "Север;P07;Тёплый;21900;3" in data
            assert ("Север;P07;Тёплый;20900;3" in data) == (side == "after")
        layout(page)
        page.click(".samples summary")
        page.evaluate("document.fonts.ready")
        page.evaluate("Promise.all(Array.from(document.images).map(i=>i.decode()))")
        layout(page)
        if page.is_visible(".jump"):
            page.click(".jump")
            assert page.url.endswith("#proposal")
            assert page.locator("#proposal .solid").bounding_box()["y"] < page.viewport_size["height"]
        if language == "ru":
            page.click("#lang")
    page.click(".brand")
    page.wait_for_url(base + "?lang=en")
    page.wait_for_selector("article")
    assert page.locator(".vendors").get_attribute("href") == "programs-en.html"


def direct_load(browser, base):
    # A permission failure must leave the intended URL available without clipboard access.
    page = browser.new_page(viewport={"width": 320, "height": 650})
    page.add_init_script("Object.defineProperty(navigator,'clipboard',{value:undefined})")
    page.goto(base + "?lang=en&pick=intake,webhooks")
    assert page.locator("article h2").all_inner_texts() == ["From a form to a CRM", "DeliveryDiff"]
    card = page.locator('[data-id="webhooks"]')
    assert card.locator(".launch").get_attribute("href") == LIVE + "deliverydiff/?lang=en"
    assert card.locator(".code").get_attribute("href") == "https://github.com/DarkSoft010210/deliverydiff"
    card.locator(".walk").click()
    assert "/order/amount" in page.inner_text("#detail")
    layout(page)
    page.goto(base + "?lang=en&work=pricebook")
    page.wait_for_selector("#detail[open]")
    page.click(".copy-one")
    assert page.is_visible("#manual")
    assert page.input_value("#address") == LIVE + "pricebook-diff/?lang=en&filter=review"
    layout(page)
    page.keyboard.press("Escape")
    assert page.is_visible("#detail")
    page.click("#exit")
    assert page.url == base + "?lang=en"
    page.click("[data-id=collector] .choose")
    page.click("#copy")
    assert page.input_value("#address") == base + "?lang=en&pick=collector"
    layout(page)
    page.close()
    plain = browser.new_page(java_script_enabled=False)
    plain.goto(base)
    assert plain.locator("#fallback a:visible").count() == 13
    plain.click("footer [data-programs]")
    assert plain.locator("article").count() == 3
    plain.click("#lang")
    plain.click(".samples summary")
    assert plain.locator(".samples a[download]:visible").count() == 2
    assert plain.locator("#proposal .solid").inner_text().strip() == "Suggest an integration"
    plain.close()


def run():
    target = nullcontext(LIVE) if "--live" in sys.argv else local_site()
    with target as base, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv("BROWSER_EXECUTABLE"))
        for width in WIDTHS:
            failures = []
            page = browser.new_page(viewport={"width": width, "height": 850}, reduced_motion="reduce")
            page.set_default_timeout(12000)
            page.on("pageerror", lambda exc, log=failures: log.append(str(exc)))
            page.on("response", lambda r, log=failures: log.append(r.status) if r.status >= 400 else None)
            page.on(
                "request",
                lambda r, log=failures: (
                    log.append(r.method)
                    if r.method != "GET" or urlsplit(r.url).netloc != urlsplit(base).netloc
                    else None
                ),
            )
            page.add_init_script("""Object.defineProperty(navigator,'clipboard',{
                value:{writeText: async value=>{window.copiedURL=value}}
            })""")
            page.goto(base)
            page.wait_for_selector("article")
            overview(page, base)
            check_transfers(page, base)
            check_programs(page, base)
            assert not failures, failures
            print(width, "passed")
            page.close()
        direct_load(browser, base)
        print("Permission fallback, direct link and JavaScript-free navigation passed")
        browser.close()


if __name__ == "__main__":
    run()
