"""AI reports can cover a single account

Revision ID: 0003
Revises: 0002
Create Date: 2026-12-10 14:30:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '0003'
down_revision: Union[str, Sequence[str], None] = '0002'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    with op.batch_alter_table('ai_reports', schema=None) as batch_op:
        batch_op.add_column(sa.Column('account_id', sa.Integer(), nullable=True))
        batch_op.create_index(batch_op.f('ix_ai_reports_account_id'), ['account_id'], unique=False)
        batch_op.create_foreign_key('fk_ai_reports_account_id', 'accounts', ['account_id'], ['id'], ondelete='SET NULL')


def downgrade() -> None:
    """Downgrade schema."""
    with op.batch_alter_table('ai_reports', schema=None) as batch_op:
        batch_op.drop_constraint('fk_ai_reports_account_id', type_='foreignkey')
        batch_op.drop_index(batch_op.f('ix_ai_reports_account_id'))
        batch_op.drop_column('account_id')
