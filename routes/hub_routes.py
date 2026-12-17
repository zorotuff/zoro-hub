from flask import (
    render_template,
    redirect,
    url_for,
    session
)

from app import app

from profiles import (
    get_profile,
    create_profile,
    save_profile,
    avatar_url,
    banner_url
)

from services.shop_service import theme_css_classes

from config import THEMES


def get_user_profile():

    username = session.get("username")

    if not username:
        return None

    profile = get_profile(username)

    if profile is None:
        profile = create_profile(username)

    return profile


@app.route("/hub")
def hub():

    if "username" not in session:
        return redirect(url_for("index"))

    profile = get_user_profile()

    portals = [
        {
            "kind": "space",
            "name": "Space Shooter",
            "caption": "THE COMBAT GRID",
            "category": "ACTION / SURVIVAL",
            "description": "Take control, evade incoming threats and survive wave after wave in the combat arena.",
            "tag_a": "ARCADE",
            "tag_b": "SURVIVAL",
            "symbol": "✦",
            "url": url_for("space_shooter"),
        },
        {
            "kind": "kitty",
            "name": "Kitty Dash",
            "caption": "THE ROOFTOPS",
            "category": "ARCADE / RUNNER",
            "description": "Keep moving across the rooftops, clear each gap and push your run a little farther.",
            "tag_a": "RUNNER",
            "tag_b": "REACTION",
            "symbol": "⌁",
            "url": url_for("kitty_dash"),
        },
        {
            "kind": "chess",
            "name": "Chess Master",
            "caption": "THE QUIET ROOM",
            "category": "STRATEGY",
            "description": "Read the board, plan beyond the next move and take on the computer at your chosen level.",
            "tag_a": "TACTICS",
            "tag_b": "STRATEGY",
            "symbol": "♞",
            "url": url_for("chess"),
        },
        {
            "kind": "ttt",
            "name": "Tic Tac Toe",
            "caption": "THE GRID",
            "category": "STRATEGY / CLASSIC",
            "description": "A small board with no room for careless moves. Choose your difficulty and play.",
            "tag_a": "CLASSIC",
            "tag_b": "QUICK MATCH",
            "symbol": "×",
            "url": url_for("tic_tac_toe"),
        },
        {
            "kind": "multi",
            "name": "Multiplayer",
            "caption": "THE SOCIAL DISTRICT",
            "category": "LIVE / COMMUNITY",
            "description": "Meet other players, find a room and jump into the multiplayer games available in the Hub.",
            "tag_a": "SOCIAL",
            "tag_b": "LIVE MATCHES",
            "symbol": "◎",
            "url": url_for("multiplayer_hub"),
        },
        {
            "kind": "exchange",
            "name": "The Exchange",
            "caption": "THE ITEM VAULT",
            "category": "CUSTOMIZATION",
            "description": "Browse the Hub shop, spend your coins and customize your player profile.",
            "tag_a": "SHOP",
            "tag_b": "COLLECTIONS",
            "symbol": "◇",
            "url": url_for("zoro_shop.shop"),
        },
    ]

    return render_template(
        "hub_nexus.html",
        profile=profile,
        avatar_src=avatar_url(profile),
        banner_src=banner_url(profile),
        theme_classes=theme_css_classes(profile.get("profile_theme")),
        themes=THEMES,
        portals=portals
    )


@app.route("/hubv6")
def hub_v6():

    return redirect(url_for("hub"))
