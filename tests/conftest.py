import pytest
from unittest.mock import AsyncMock, MagicMock, patch


@pytest.fixture
def mock_hass():
    hass = MagicMock()
    hass.config.media_dirs = {"local": "/tmp/test_media"}
    hass.states = MagicMock()
    return hass


@pytest.fixture
def patched_store():
    with patch("custom_components.familienkalender.storage.Store") as MockStore:
        instance = MockStore.return_value
        instance.async_load = AsyncMock(return_value=None)
        instance.async_save = AsyncMock()
        yield instance
