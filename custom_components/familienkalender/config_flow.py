from __future__ import annotations
import voluptuous as vol
from homeassistant import config_entries
from .const import DOMAIN

_COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6"]


class FamilienkalenderConfigFlow(config_entries.ConfigFlow, domain=DOMAIN):
    VERSION = 1

    def __init__(self) -> None:
        self._persons: list[dict] = []
        self._num_persons = 2
        self._current_person = 0

    async def async_step_user(self, user_input=None):
        if user_input is not None:
            self._num_persons = user_input["num_persons"]
            return await self.async_step_person()
        return self.async_show_form(
            step_id="user",
            data_schema=vol.Schema({vol.Required("num_persons", default=2): vol.In([2, 3])}),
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
        return self.async_show_form(
            step_id="person",
            data_schema=vol.Schema({
                vol.Required("name"): str,
                vol.Required("color", default=_COLORS[self._current_person % len(_COLORS)]): str,
                vol.Required("avatar", default="👤"): str,
                vol.Required("calendar_entity"): str,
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
                vol.Required("weather_entity", default="weather.home"): str,
                vol.Required("media_folder", default="familienfotos"): str,
            }),
        )
