import json
import unittest
from pathlib import Path

from akouo_contract import __version__
from akouo_contract.router import ROUTER_ID, has_any_term, names_only_absences, route, route_account, rules

FIXTURES = Path(__file__).parent / "fixtures"
ROOT = Path(__file__).resolve().parents[1]


class ReferenceParity(unittest.TestCase):
    def test_packaged_rules_are_the_reference_apps_rules(self):
        shipped = json.loads((ROOT / "app/src/akouo/routerRules.json").read_text())
        self.assertEqual(rules(), shipped)
        self.assertEqual(len(rules()["modes"]), 16)
        self.assertNotIn("agent-native-listening", rules()["modes"], "the reference app scores 16 modes")

    def test_routes_match_the_reference_app(self):
        cases = {c["name"]: c for c in json.loads((FIXTURES / "router-cases.json").read_text())}
        for expected in json.loads((FIXTURES / "router-parity.json").read_text()):
            case = cases[expected["name"]]
            got = route(
                prompt=case.get("prompt", ""),
                object_name=case.get("object_name", ""),
                input_type=case.get("input_type", "unknown"),
                command=case.get("command"),
                audio_inspection=bool(case.get("audio_inspection")),
            )
            with self.subTest(case=expected["name"]):
                for key in ("primary", "secondary", "corrective", "confidence", "route_reasoning"):
                    self.assertEqual(got[key], expected[key], key)

    def test_term_matching_is_whole_word_with_a_plural(self):
        self.assertTrue(has_any_term("Two Songs!", ["song"]))
        self.assertTrue(has_any_term("melodies", ["melody"]))
        self.assertFalse(has_any_term("songbird", ["song"]))
        self.assertFalse(has_any_term("", ["song"]))
        self.assertEqual(ROUTER_ID, f"akouo-contract/router {__version__}")


class AccountRouting(unittest.TestCase):
    def test_music_soundscape_and_material_accounts_route_to_their_ears(self):
        music = route_account("A looped melody over a steady pulse, with a bass drone and a chord change.")
        self.assertEqual(music["primary"], "musical-aesthetic-listening")
        self.assertIn("music", music["heard_as"])
        field = route_account("Birds and wind in a forest; a river runs under the soundscape.")
        self.assertEqual(field["primary"], "ecological-posthuman-listening")
        self.assertIn("soundscape", field["heard_as"])
        matter = route_account("A low rumble with feedback and resonance.")
        self.assertEqual(matter["primary"], "material-event-listening")

    def test_negated_mentions_do_not_count(self):
        account = route_account("No speech or voice is audible; birds and wind in a forest.")
        self.assertNotIn("speech", account["heard_as"])
        self.assertEqual(account["primary"], "ecological-posthuman-listening")

    def test_steady_noise_is_a_signal_before_it_is_music_or_material(self):
        hum = route_account("A low-frequency hum with subtle modulation, possibly from distant machinery or an HVAC system.")
        self.assertEqual(hum["primary"], "signal-inspection-listening")
        self.assertIn("signal", hum["heard_as"])
        hiss = route_account("A steady drone under a constant hiss and static.")
        self.assertEqual(hiss["primary"], "signal-inspection-listening")
        self.assertIn("musical-aesthetic-listening", (hiss["secondary"], hiss["corrective"], *[x["mode"] for x in hiss["scores"]]))
        music = route_account("A drone under a looped melody and a slow pulse.")
        self.assertEqual(music["primary"], "musical-aesthetic-listening", "a drone alone is still music")

    def test_an_account_of_only_negations_asks_what_is_there(self):
        for account in (
            "No discernible speech, music or event.",
            "No speech, no music, and nothing else is audible.",
            "There is no voice, melody, birds, rhythm or event.",
        ):
            got = route_account(account)
            with self.subTest(account=account):
                self.assertEqual(got["primary"], "signal-inspection-listening")
                self.assertEqual(got["confidence"], "low")
                self.assertNotIn("music", got["heard_as"])
                self.assertNotIn("speech", got["heard_as"])
                self.assertIn("only what is absent", got["reasoning"])
        self.assertTrue(names_only_absences("no discernible speech, music or event"))
        self.assertFalse(names_only_absences("no speech is audible; birds and wind in a forest"))
        self.assertFalse(names_only_absences("birds or wind"), "nothing is negated")
        self.assertFalse(names_only_absences(""))

    def test_a_negated_list_ends_with_its_last_item(self):
        account = route_account("No speech, music or birds. A river runs over stones.")
        self.assertEqual(account["primary"], "ecological-posthuman-listening")
        self.assertNotIn("music", account["heard_as"])
        kept = route_account("Birds or wind, and a river.")
        self.assertEqual(kept["primary"], "ecological-posthuman-listening", "an 'or' with no negation drops nothing")

    def test_speech_inside_a_soundscape_does_not_capture_the_route(self):
        account = route_account("A voice speaks over birds in a forest soundscape; a speaker talks.")
        self.assertEqual(account["primary"], "ecological-posthuman-listening")
        self.assertIn("speech", account["heard_as"])
        self.assertIn("does not capture", account["reasoning"])
        voiced = route_account("A voice speaks over birds in a forest soundscape.", command="/voice")
        self.assertEqual(voiced["primary"], "voice-speech-listening")

    def test_an_ambiguous_word_does_not_overturn_a_voice_route(self):
        voiced = route_account("A voice speaks; a speaker talks in an interview.")
        self.assertEqual(voiced["primary"], "voice-speech-listening")
        self.assertIn("speech", voiced["heard_as"])

    def test_a_task_frame_weighs_without_deciding_alone(self):
        framed = route_account("Hiss and a distant hum.", command="/field")
        self.assertEqual(framed["primary"], "ecological-posthuman-listening")
        self.assertIn(framed["confidence"], {"high", "medium", "low"})

    def test_empty_silent_and_generated_accounts(self):
        empty = route_account("")
        self.assertEqual(empty["confidence"], "undetermined")
        self.assertEqual(empty["heard_as"], ["unknown"])
        silent = route_account("Near silence; nothing audible beyond hiss.")
        self.assertIn("silence", silent["heard_as"])
        generated = route_account("A melody.", generated=True)
        self.assertIn("generated", generated["heard_as"])

    def test_sentence_boundary_resets_negation_scope(self):
        account = route_account("No speech. Piano melody plays.")
        self.assertEqual(account["primary"], "musical-aesthetic-listening")
        self.assertIn("music", account["heard_as"])
        self.assertNotIn("speech", account["heard_as"])
        self.assertFalse(names_only_absences("No speech. Piano melody plays."))
        semicolon = route_account("No voice; a bass drone.")
        self.assertEqual(semicolon["primary"], "musical-aesthetic-listening")
        self.assertNotIn("speech", semicolon["heard_as"])

    def test_zero_match_non_empty_account_is_undetermined(self):
        unmatched = route_account("Something faint and indistinct.")
        self.assertEqual(unmatched["confidence"], "undetermined")
        self.assertEqual(unmatched["heard_as"], ["unknown"])
        self.assertEqual(unmatched["scores"], [])

    def test_vococentrism_downgrades_high_confidence_to_medium(self):
        from unittest.mock import patch

        fake_rules = {
            "modes": ["voice-speech-listening", "musical-aesthetic-listening", "signal-inspection-listening"],
            "corrective_modes": ["signal-inspection-listening"],
            "rules": [
                {"mode": "voice-speech-listening", "weight": 10, "reason": "Voice.", "terms": ["voice"]},
                {"mode": "musical-aesthetic-listening", "weight": 5, "reason": "Music.", "terms": ["melody"]},
            ],
        }
        with patch("akouo_contract.router.rules", return_value=fake_rules):
            got = route_account("A voice sings a melody.")
        self.assertEqual(got["primary"], "musical-aesthetic-listening")
        self.assertEqual(got["confidence"], "medium")
        self.assertIn("does not capture", got["reasoning"])

    def test_names_only_absences_evaluated_once_per_score(self):
        from unittest.mock import patch

        with patch("akouo_contract.router.names_only_absences", return_value=False) as spy:
            route(prompt="A looped melody over a steady pulse", input_type="sound_prompt")
            self.assertEqual(spy.call_count, 1)
        with patch("akouo_contract.router.names_only_absences", return_value=False) as spy:
            route_account("A looped melody over a steady pulse")
            self.assertEqual(spy.call_count, 1)

    def test_the_alternative_reading_points_somewhere_not_yet_heard(self):
        music = route_account("A looped melody over a steady pulse.", heard={"acoulogical-object-listening"})
        self.assertNotIn("acoulogical-object-listening", music["alternative_reading"].split(":")[0])
        self.assertTrue(music["alternative_reading"].startswith("The same excerpt could be heard through"))
        self.assertLessEqual(len(music["reasoning"]), 2000)
        self.assertEqual(music["router"], ROUTER_ID)


if __name__ == "__main__":
    unittest.main()
