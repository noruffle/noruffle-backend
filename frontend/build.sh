#!/bin/sh
set -eu
cd "$(dirname "$0")"
cargo build --locked --target wasm32-unknown-unknown --release
wasm-bindgen --target web --out-dir public/pkg target/wasm32-unknown-unknown/release/noruffle_web.wasm
gzip -kf9 public/pkg/*.wasm public/pkg/*.js
