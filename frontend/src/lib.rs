use gpui::{
    App, AssetSource, AsyncApp, Context, FontWeight, ObjectFit, SharedString, StyledImage, Window,
    div, img, prelude::*, px, rgb, svg,
};
use serde::Deserialize;
use std::{borrow::Cow, cell::OnceCell};
use wasm_bindgen::prelude::*;

#[wasm_bindgen]
extern "C" {
    fn snapshot() -> String;
    fn dispatch(action: &str, id: usize);
    fn measured(height: f32);
}

thread_local! {
    static APP: OnceCell<AsyncApp> = const { OnceCell::new() };
}

#[wasm_bindgen]
pub fn refresh() {
    APP.with(|app| {
        if let Some(app) = app.get() {
            app.refresh();
        }
    });
}

struct Assets;
impl AssetSource for Assets {
    fn load(&self, path: &str) -> anyhow::Result<Option<Cow<'static, [u8]>>> {
        macro_rules! assets {
            ($($name:literal),*) => {match path {
                $($name => Some(Cow::Borrowed(include_bytes!(concat!("../public/assets/", $name)).as_slice()))),*,
                _ => None,
            }};
        }
        Ok(assets!(
            "alex.jpg",
            "anna.jpg",
            "misha.jpg",
            "vera.jpg",
            "denis.jpg",
            "sea.jpg",
            "sail.jpg",
            "forest.jpg",
            "tower.jpg",
            "verified.svg",
            "like.svg",
            "liked.svg",
            "reply.svg",
            "share.svg",
            "save.svg",
            "saved.svg",
            "repost.svg",
            "more.svg"
        ))
    }
    fn list(&self, _: &str) -> anyhow::Result<Vec<SharedString>> {
        Ok(vec![])
    }
}

#[derive(Deserialize)]
struct Post {
    id: usize,
    author: String,
    avatar: String,
    time: String,
    verified: bool,
    text: String,
    photos: Vec<String>,
    liked: bool,
    saved: bool,
    reposted: bool,
    likes: usize,
    replies: usize,
    reposts: usize,
}

#[derive(Deserialize)]
struct State {
    posts: Vec<Post>,
    tabs: Vec<String>,
    active: usize,
    dark: bool,
}

struct Feed;

impl Render for Feed {
    fn render(&mut self, win: &mut Window, _: &mut Context<Self>) -> impl IntoElement {
        let state: State = serde_json::from_str(&snapshot()).expect("Invalid feed snapshot");
        let width = f32::from(win.viewport_size().width);
        let small = width < 600.;
        let pad = if width < 370. {
            13.
        } else if small {
            18.
        } else {
            28.
        };
        let (bg, ink, muted, line, action) = if state.dark {
            (0x222934, 0xf5f7fa, 0xabbcd0, 0x364253, 0xabbcd0)
        } else {
            (0xffffff, 0x293442, 0x758396, 0xe3e8f0, 0x617086)
        };
        let mut feed = div()
            .flex()
            .flex_col()
            .w_full()
            .bg(rgb(bg))
            .font_family("Manrope")
            .font_weight(FontWeight::MEDIUM)
            .text_color(rgb(ink))
            .on_children_prepainted(|bounds, _, _| {
                if let Some(last) = bounds.last() {
                    measured(f32::from(last.bottom()).ceil());
                }
            });
        if !state.tabs.is_empty() {
            let mut tabs = div()
                .flex()
                .w_full()
                .flex_none()
                .h(px(if small { 51. } else { 59. }));
            for (index, title) in state.tabs.into_iter().enumerate() {
                let active = index == state.active;
                tabs = tabs.child(
                    div()
                        .id(("tab", index))
                        .flex()
                        .items_center()
                        .justify_center()
                        .flex_1()
                        .cursor_pointer()
                        .text_size(px(if small { 14. } else { 15. }))
                        .font_weight(FontWeight::BOLD)
                        .text_color(rgb(if active { ink } else { muted }))
                        .border_b(px(if active { 2. } else { 1. }))
                        .border_color(rgb(if active { ink } else { line }))
                        .hover(move |el| el.text_color(rgb(ink)))
                        .child(title)
                        .on_click(move |_, _, _| dispatch("tab", index)),
                );
            }
            feed = feed.child(tabs);
        }
        for (index, post) in state.posts.into_iter().enumerate() {
            let id = post.id;
            let name = div()
                .flex()
                .items_center()
                .gap(px(if small { 4. } else { 6. }))
                .h(px(23.))
                .child(
                    div()
                        .text_size(px(if width < 370. {
                            13.
                        } else if small {
                            14.
                        } else {
                            15.5
                        }))
                        .font_weight(FontWeight::EXTRA_BOLD)
                        .child(post.author),
                )
                .when(post.verified, |el| {
                    el.child(img("verified.svg").size(px(16.)))
                })
                .child(
                    div()
                        .ml(px(4.))
                        .text_size(px(if small { 12. } else { 14. }))
                        .text_color(rgb(muted))
                        .child(post.time),
                )
                .child(div().flex_1())
                .child(
                    div()
                        .id(("more", id))
                        .cursor_pointer()
                        .p(px(3.))
                        .text_color(rgb(muted))
                        .hover(move |el| el.text_color(rgb(ink)))
                        .child(svg().text_color(rgb(muted)).path("more.svg").size(px(21.)))
                        .on_click(move |_, _, _| dispatch("more", id)),
                );
            let mut body = div()
                .flex()
                .flex_col()
                .flex_1()
                .min_w_0()
                .child(name)
                .child(
                    div()
                        .mt(px(5.))
                        .line_height(px(if small { 22.5 } else { 24. }))
                        .text_size(px(if small { 15. } else { 16. }))
                        .child(post.text),
                );
            if !post.photos.is_empty() {
                let height = px(if small {
                    (width * 0.42).clamp(125., 225.)
                } else {
                    250.
                });
                let mut gallery = div()
                    .flex()
                    .w_full()
                    .h(height)
                    .mt(px(if small { 12. } else { 15. }))
                    .gap(px(if small { 5. } else { 7. }));
                for (i, picture) in post.photos.into_iter().enumerate() {
                    gallery = gallery.child(
                        div()
                            .id(("photo", id * 10 + i))
                            .flex_1()
                            .min_w_0()
                            .flex()
                            .overflow_hidden()
                            .h(height)
                            .cursor_pointer()
                            .child(
                                img(picture)
                                    .w_full()
                                    .h(height)
                                    .min_h_0()
                                    .min_w_0()
                                    .rounded(px(if small { 12. } else { 16. }))
                                    .object_fit(ObjectFit::Cover),
                            )
                            .on_click(move |_, _, _| dispatch("photo", id * 10 + i)),
                    );
                }
                body = body.child(gallery);
            }
            let mut actions = div()
                .flex()
                .items_center()
                .h(px(28.))
                .gap(px(if width < 370. {
                    11.
                } else if small {
                    16.
                } else {
                    23.
                }))
                .mt(px(if small { 11. } else { 14. }));
            for (key, icon, count, color) in [
                (
                    "like",
                    if post.liked { "liked.svg" } else { "like.svg" },
                    Some(post.likes),
                    if post.liked { 0xd34b69 } else { action },
                ),
                ("reply", "reply.svg", Some(post.replies), action),
                (
                    "repost",
                    "repost.svg",
                    Some(post.reposts),
                    if post.reposted { 0x43888e } else { action },
                ),
                ("share", "share.svg", None, action),
                (
                    "save",
                    if post.saved { "saved.svg" } else { "save.svg" },
                    None,
                    if post.saved { 0x4881bf } else { action },
                ),
            ] {
                if key == "save" {
                    actions = actions.child(div().flex_1());
                }
                actions = actions.child(
                    div()
                        .id((key, id))
                        .flex()
                        .items_center()
                        .cursor_pointer()
                        .h_full()
                        .gap(px(if small { 5. } else { 7. }))
                        .text_size(px(if small { 13. } else { 14. }))
                        .font_weight(FontWeight::SEMIBOLD)
                        .text_color(rgb(color))
                        .hover(move |el| el.text_color(rgb(ink)))
                        .child(svg().text_color(rgb(color)).path(icon).size(px(if small {
                            19.
                        } else {
                            21.
                        })))
                        .when_some(count, |el, n| el.child(n.to_string()))
                        .on_click(move |_, _, _| dispatch(key, id)),
                );
            }
            feed = feed.child(
                div()
                    .flex()
                    .flex_none()
                    .w_full()
                    .gap(px(if small { 11. } else { 14. }))
                    .px(px(pad))
                    .pt(px(if small { 19. } else { 23. }))
                    .pb(px(if small { 15. } else { 19. }))
                    .when(index > 0, |el| el.border_t_1().border_color(rgb(line)))
                    .child(
                        img(post.avatar)
                            .size(px(if small { 38. } else { 46. }))
                            .flex_none()
                            .rounded_full()
                            .object_fit(ObjectFit::Cover),
                    )
                    .child(body.child(actions)),
            );
        }
        feed
    }
}

#[wasm_bindgen(start)]
pub fn start() {
    gpui_platform::web_init();
    gpui_platform::single_threaded_web()
        .with_assets(Assets)
        .run(|cx: &mut App| {
            APP.with(|app| {
                let _ = app.set(cx.to_async());
            });
            cx.text_system()
                .add_fonts(vec![
                    Cow::Borrowed(include_bytes!("../fonts/Medium.ttf").as_slice()),
                    Cow::Borrowed(include_bytes!("../fonts/Bold.ttf").as_slice()),
                ])
                .expect("Font");
            cx.open_window(Default::default(), |_, cx| cx.new(|_| Feed))
                .detach_and_log_err(cx);
            cx.activate(true);
        });
}
