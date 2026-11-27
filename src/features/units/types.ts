export interface Unit {
  id: string
  pdfId: string
  name: string
  createdAt: string
  updatedAt: string
  deletedAt: string | null
}

export interface UnitCreateInput {
  name: string
  pdfId: string
}

export interface UnitUpdateInput {
  name: string
}
