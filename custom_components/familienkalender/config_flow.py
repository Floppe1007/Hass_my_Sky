from __future__ import annotations
import voluptuous as vol
from homeassistant import config_entries
from homeassistant.helpers.selector import (
    EntitySelector,
    EntitySelectorConfig,
    SelectSelector,
    SelectSelectorConfig,
    SelectSelectorMode,
    TextSelector,
    TextSelectorConfig,
    TextSelectorType,
)
from .const import DOMAIN

_COLORS = [
    {"value": "#3b82f6", "label": "Blau"},
    {"value": "#10b981", "label": "Grün"},
    {"value": "#f59e0b", "label": "Gelb"},
    {"value": "#ef4444", "label": "Rot"},
    {"value": "#8b5cf6", "label": "Lila"},
]


class FamilienkalenderConfigFlow(config_entries.ConfigFlow, domain=DOMAIN):
    VERSION = 1

    def __init__(self) -> None:
        self._persons: list[dict] = []
        self._num_persons = 2
        self._current_person = 0

    async def async_step_user(self, user_input=None):
        if user_input is not None:
            self._num_persons = int(user_input["num_persons"])
            return await self.async_step_person()
        return self.async_show_form(
            step_id="user",
            data_schema=vol.Schema({
                vol.Required("num_persons", default="2"): SelectSelector(
                    SelectSelectorConfig(
                        options=[{"value": "2", "label": "2 Personen"}, {"value": "3", "label": "3 Personen"}],
                        mode=SelectSelectorMode.LIST,
                    )
                ),
            }),
        )

    async def async_step_person(self, user_input=None):
        if user_input is not None:
            self._persons.append({
                "id": user_input["name"].lower().replace(" ", "_"),
                "name": user_input["name"],
                "color": user_input["color"],
                "avatar": user_input["avatar"],
                "calendar_entity": user_input["calendar_entity"],
            })
            self._current_person += 1
            if self._current_person < self._num_persons:
                return await self.async_step_person()
            return await self.async_step_finish()

        default_color = _COLORS[self._current_person % len(_COLORS)]["value"]
        return self.async_show_form(
            step_id="person",
            data_schema=vol.Schema({
                vol.Required("name"): TextSelector(TextSelectorConfig(type=TextSelectorType.TEXT)),
                vol.Required("avatar", default="👤"): TextSelector(TextSelectorConfig(type=TextSelectorType.TEXT)),
                vol.Required("color", default=default_color): SelectSelector(
                    SelectSelectorConfig(options=_COLORS, mode=SelectSelectorMode.LIST)
                ),
                vol.Required("calendar_entity"): EntitySelector(
                    EntitySelectorConfig(domain="calendar")
                ),
            }),
            description_placeholders={"person_num": str(self._current_person + 1)},
        )

    async def async_step_finish(self, user_input=None):
        if user_input is not None:
            return self.async_create_entry(
                title="Familienkalender",
                data={
                    "persons": self._persons,
                    "weather_entity": user_input["weather_entity"],
                    "media_folder": user_input["media_folder"],
                },
            )
        return self.async_show_form(
            step_id="finish",
            data_schema=vol.Schema({
                vol.Required("weather_entity", default="weather.home"): EntitySelector(
                    EntitySelectorConfig(domain="weather")
                ),
                vol.Required("media_folder", default="familienfotos"): TextSelector(
                    TextSelectorConfig(type=TextSelectorType.TEXT)
                ),
            }),
        )
