from django.db import models


class TimeStampedModel(models.Model):
    """
    Abstract base model that adds created_at / updated_at fields.

    Other apps' models can inherit this instead of redefining
    created_at/updated_at every time, e.g.:

        class SomeModel(TimeStampedModel):
            ...

    This is "abstract" (see Meta below), so Django will NOT create a
    database table for TimeStampedModel itself - it just adds these
    two fields to whichever model inherits from it.
    """

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True
