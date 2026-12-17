from flask import render_template, redirect, url_for, session

from app import app

from profiles import (
    get_profile,
    create_profile,
    avatar_url,
    banner_url,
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
        {"key": "shop", "name": "SHOP", "url": url_for("zoro_shop.shop")},
        {"key": "games", "name": "GAMES", "url": "#games"},
        {"key": "multiplayer", "name": "MULTIPLAYER", "url": url_for("multiplayer_hub")},
        {"key": "social", "name": "SOCIAL", "url": url_for("profile")},
        {"key": "settings", "name": "SETTINGS", "url": url_for("settings")},
    ]

    games = [
        {
            "title": "Tic Tac Toe",
            "genre": "STRATEGY",
            "art": "ttt",
            "symbol": "×",
            "description": "A clean strategy classic. Play against the AI or challenge someone in multiplayer.",
            "url": url_for("tic_tac_toe"),
        },
        {
            "title": "Kitty Dash",
            "genre": "ARCADE / RUNNER",
            "art": "kitty",
            "symbol": "⌁",
            "description": "A fast platform runner. Dodge obstacles, keep moving and collect coins.",
            "url": url_for("kitty_dash"),
        },
        {
            "title": "Chess Master",
            "genre": "STRATEGY",
            "art": "chess",
            "symbol": "♞",
            "description": "Read the board, plan ahead and sharpen your tactics against the computer.",
            "url": url_for("chess"),
        },
        {
            "title": "Space Shooter",
            "genre": "ACTION / ARCADE",
            "art": "space",
            "symbol": "✦",
            "description": "Take control of your ship and survive waves of enemy attacks.",
            "url": url_for("space_shooter"),
        },
    ]

    return render_template(
        "hub_nexus.html",
        profile=profile,
        avatar_src=avatar_url(profile),
        banner_src=banner_url(profile),
        theme_classes=theme_css_classes(profile.get("profile_theme")),
        themes=THEMES,
        portals=portals,
        games=games,
    )


@app.route("/hubv6")
def hub_v6():
    return redirect(url_for("hub"))
