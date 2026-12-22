"""Base mixins shared by classes on all layers."""

import logging
from typing import ClassVar


class Loggable:
    """Mixin: provides ``self._log`` named after the concrete class."""

    _log: ClassVar[logging.Logger]

    def __init_subclass__(cls, **kwargs: object) -> None:
        super().__init_subclass__(**kwargs)
        cls._log = logging.getLogger(f"{cls.__module__}.{cls.__name__}")
