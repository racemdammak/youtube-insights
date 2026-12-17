import pytest

import analyze
from analyze import build_prompt, build_result, group_transcript, pick_captions, read_comments

INFO = {"id": "arj7oStGLkU", "title": "Talk", "duration": 100}
SEGMENTS = [(0.5, "Hello\nthere"), (12, "friend"), (60.2, "Later")]
COMMENTS = read_comments({"comments": [
    {"id": "a", "parent": "root", "author_id": "ann", "text": "Old posts", "like_count": 3},
    {"id": "b", "parent": "a", "author_id": "ann", "text": "Very\nold", "like_count": None},
    {"id": "c", "parent": "root", "author_id": "bob", "text": "Posts from 2022", "like_count": 1},
    {"id": "d", "parent": "c", "author_id": "maker", "text": "Add a date", "author_is_uploader": True},
    {"id": "e", "parent": "root", "author_id": "spam", "text": "Buy my book"},
    {"id": "f", "parent": "root", "author_id": "x", "text": " "},
]})


def answer(**changes):
    return {"headline": "A", "lesson": "C", "verdict": "Skip it", "verdict_reason": "D",
            "best_start": 58, "best_end": 90, "insights": [{"t": 61, "title": "x", "line": "y"}],
            "summary": {"intro": "i", "points": []}, "questions": [],
            "viewers": "v", "adverts": [], "themes": [], "worked": [], "failed": [], "asked": [], **changes}


def test_captions_prefer_spoken_language_over_translations():
    info = {"language": "fr", "subtitles": {"live_chat": "chat", "en": "translated"},
            "automatic_captions": {"en": "auto-en", "fr-orig": "original"}}
    assert pick_captions(info) == "original"
    assert pick_captions({**info, "subtitles": {"en": "translated", "fr-FR": "manual"}}) == "manual"


def test_no_captions_means_none():
    assert pick_captions({"subtitles": {"live_chat": "chat"}, "automatic_captions": {}}) is None


def test_transcript_is_grouped_with_times():
    assert group_transcript(SEGMENTS) == [(0, "Hello there friend"), (60, "Later")]


def test_times_move_to_real_moments_and_stay_in_order():
    insight = answer()["insights"][0]
    result = build_result(INFO, SEGMENTS, [], answer(insights=[insight, {**insight, "t": 3}]))
    assert [i["t"] for i in result["insights"]] == [0, 60]
    assert (result["best_start"], result["best_end"]) == (60, 90)


@pytest.mark.parametrize("end", [5, 9999])
def test_impossible_best_part_ends_with_the_video(end):
    assert build_result(INFO, SEGMENTS, [], answer(best_end=end))["best_end"] == 100


def viewers(**changes):
    return build_result(INFO, SEGMENTS, COMMENTS, answer(**changes))["viewers"]


def test_claude_sees_who_wrote_each_comment_and_what_it_answers():
    assert "[1] (0 likes, reply to 0) Very old\n" in build_prompt(INFO, SEGMENTS, COMMENTS)
    assert "[3] (0 likes, creator, reply to 2) Add a date\n" in build_prompt(INFO, SEGMENTS, COMMENTS)


def test_people_are_counted_once_without_adverts_creator_or_invented_comments():
    result = viewers(adverts=[4, 3, 99], themes=[
        {"point": "lonely", "side": "negative", "ids": [2], "best": 2}, {"point": "old", "side": "positive", "ids": [0, 1, 2, 3, 4, 77], "best": 0},
        {"point": "advert", "side": "positive", "ids": [4], "best": 4}, {"point": "invented", "side": "positive", "ids": [50], "best": 50}])
    assert result["themes"] == [{"point": "old", "quote": "Old posts", "likes": 3, "people": 2, "negative": False},
                                {"point": "lonely", "quote": "Posts from 2022", "likes": 1, "people": 1, "negative": True}]
    assert (result["read"], result["adverts"]) == (5, 1)
    assert viewers(worked=[{"point": "p", "id": 1}, {"point": "q", "id": -1}])["worked"] == [{"point": "p", "quote": "Very old", "likes": 0}]


@pytest.mark.parametrize("answer_id, t, source, time", [(3, -1, "creator", None), (0, -1, "viewer", None), (-1, 58, "video", 60),
                                                        (99, -1, "none", None), (4, -1, "none", None)])
def test_answers_need_a_real_source(answer_id, t, source, time):
    asked = {"question": "How?", "ids": [2], "answer": "So", "answer_id": answer_id, "t": t}
    result = viewers(adverts=[4], asked=[asked, {**asked, "ids": [88]}])["asked"]
    assert result == [{"question": "How?", "people": 1, "answer": "So" if source != "none" else "", "source": source, "t": time}]


def test_creator_answer_from_another_conversation_is_not_used():
    asked = {"question": "How?", "ids": [0], "answer": "So", "answer_id": 3, "t": -1}
    assert viewers(asked=[asked])["asked"][0]["source"] == "none"
    assert viewers(asked=[{**asked, "t": 58}])["asked"][0]["source"] == "video"


def test_point_survives_an_unusable_best_quote():
    result = viewers(adverts=[4], themes=[{"point": "p", "side": "negative", "ids": [1, 0, 2], "best": 3}])["themes"]
    assert result == [{"point": "p", "quote": "Old posts", "likes": 3, "people": 2, "negative": True}]


def test_quote_is_not_repeated_under_tried_it():
    theme = {"point": "p", "side": "negative", "ids": [0], "best": 0}
    assert viewers(themes=[theme], failed=[{"point": "p", "id": 0}, {"point": "q", "id": 2}])["failed"] == [
        {"point": "q", "quote": "Posts from 2022", "likes": 1}]


def test_no_comments_means_no_verdict():
    assert build_result(INFO, SEGMENTS, [], answer())["viewers"]["verdict"] == ""


def test_no_insights_is_an_error():
    with pytest.raises(ValueError):
        build_result(INFO, SEGMENTS, [], answer(insights=[]))


class BrokenYouTube:
    def urlopen(self, url):
        raise analyze.yt_dlp.utils.YoutubeDLError("HTTP Error 429")


def test_unreadable_captions_fall_back_to_the_audio(monkeypatch):
    monkeypatch.setattr(analyze, "transcribe_audio", lambda url: [(0, "heard"), (1, " ")])
    track = [{"ext": "json3", "url": "x"}]
    assert analyze.read_speech(BrokenYouTube(), "url", track) == [(0, "heard")]
    assert analyze.read_speech(BrokenYouTube(), "url", [{"ext": "vtt"}]) == [(0, "heard")]


def test_missing_pictures_keep_the_analysis():
    result = analyze.add_pictures(BrokenYouTube(), {"thumbnail": "x", "formats": []}, {"headline": "h", "insights": [{"t": 1}]})
    assert result == {"headline": "h", "cover": "", "insights": [{"t": 1, "image": ""}]}
