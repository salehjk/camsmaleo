package com.camsmaleo.scanner.data.local

import androidx.room.Dao
import androidx.room.Delete
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Update
import kotlinx.coroutines.flow.Flow

@Dao
interface DocumentDao {
    @Query("SELECT * FROM documents ORDER BY updatedAt DESC")
    fun observeAllDocuments(): Flow<List<DocumentEntity>>

    @Query(
        """
        SELECT * FROM documents
        WHERE title LIKE '%' || :query || '%'
           OR folder LIKE '%' || :query || '%'
           OR tagsCsv LIKE '%' || :query || '%'
        ORDER BY updatedAt DESC
        """
    )
    fun searchDocuments(query: String): Flow<List<DocumentEntity>>

    @Query("SELECT * FROM documents WHERE id = :docId LIMIT 1")
    suspend fun getDocumentById(docId: Long): DocumentEntity?

    @Query("SELECT * FROM document_pages WHERE documentId = :docId ORDER BY pageIndex ASC")
    fun observePages(docId: Long): Flow<List<DocumentPageEntity>>

    @Query("SELECT * FROM document_pages WHERE documentId = :docId ORDER BY pageIndex ASC")
    suspend fun getPagesSync(docId: Long): List<DocumentPageEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertDocument(doc: DocumentEntity): Long

    @Update
    suspend fun updateDocument(doc: DocumentEntity)

    @Delete
    suspend fun deleteDocument(doc: DocumentEntity)

    @Query("DELETE FROM documents WHERE id IN (:ids)")
    suspend fun deleteDocumentsByIds(ids: List<Long>)

    @Query("UPDATE documents SET pageCount = :count, updatedAt = :updatedAt WHERE id = :docId")
    suspend fun updateDocumentPageCount(docId: Long, count: Int, updatedAt: Long)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertPages(pages: List<DocumentPageEntity>)

    @Update
    suspend fun updatePage(page: DocumentPageEntity)

    @Query("DELETE FROM document_pages WHERE id = :pageId")
    suspend fun deletePageById(pageId: Long)

    @Query("UPDATE document_pages SET filterMode = :filterMode WHERE documentId = :docId")
    suspend fun applyFilterToAllPages(docId: Long, filterMode: String)
}
