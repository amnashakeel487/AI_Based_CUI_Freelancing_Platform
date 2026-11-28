"""Pydantic schemas for earnings/transaction endpoints."""
from typing import List, Optional
from pydantic import BaseModel


class TransactionItem(BaseModel):
    id: str
    project_id: Optional[str] = None
    project_title: Optional[str] = None
    payer_id: Optional[str] = None
    payee_id: Optional[str] = None
    payee_name: Optional[str] = None      # freelancer name (client view)
    amount: float
    status: str  # held_in_escrow | released | refunded
    created_at: str
    released_at: Optional[str] = None

    class Config:
        from_attributes = True


class PaymentSummary(BaseModel):
    """Summary card data for the client payments page."""
    total_paid: float              # sum of released transactions (payer = client)
    held_in_escrow: float          # sum of held_in_escrow (pending release)
    total_refunded: float          # sum of refunded
    transaction_count: int
    recent_transactions: List[TransactionItem] = []


class EarningsSummary(BaseModel):
    total_earned: float
    released: float
    held_in_escrow: float
    refunded: float
    transaction_count: int
    recent_transactions: List[TransactionItem] = []
