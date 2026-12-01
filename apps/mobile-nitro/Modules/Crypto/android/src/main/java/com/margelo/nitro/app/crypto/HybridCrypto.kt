package com.margelo.nitro.app.crypto

import java.security.SecureRandom
import java.util.UUID

class HybridCrypto : HybridCryptoSpec() {
  override fun randomUUID(): String = UUID.randomUUID().toString()

  override fun randomBytesHex(byteCount: Double): String {
    val bytes = ByteArray(byteCount.toInt())
    random.nextBytes(bytes)
    return bytes.joinToString("") { "%02x".format(it) }
  }

  companion object : HybridCryptoSpec.Companion {
    private val random = SecureRandom()
    override fun constructor() = HybridCrypto()
  }
}
