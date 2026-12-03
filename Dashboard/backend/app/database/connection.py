
import logging
from contextlib import contextmanager

from app.config import settings

logger = logging.getLogger(__name__)


@contextmanager
def get_connection():
    """Open a connection to Full_DB and always close it afterwards."""

    if not settings.AZURE_SQL_CONNECTION_STRING:
        raise RuntimeError(
            "AZURE_SQL_CONNECTION_STRING is not set. "
            "Set DATA_SOURCE=mock to use the sample data instead."
        )

    # Imported here so mock mode does not need the ODBC driver installed.
    import pyodbc

    connection = pyodbc.connect(settings.AZURE_SQL_CONNECTION_STRING)
    try:
        yield connection
    finally:
        connection.close()


def test_connection() -> bool:
    """Returns True when Full_DB is reachable."""
    try:
        with get_connection() as connection:
            connection.cursor().execute("SELECT 1").fetchone()
        logger.info("Connected to Full_DB")
        return True
    except Exception as error:  # noqa: BLE001 - report any failure
        logger.error("Connection to Full_DB failed: %s", error)
        return False


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    test_connection()
