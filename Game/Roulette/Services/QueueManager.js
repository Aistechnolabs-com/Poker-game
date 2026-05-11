const Sys = require('../../../Boot/Sys');

// Background asynchronous queue strictly for Admin Transactions
const transactionQueue = [];
let isProcessingTransaction = false;

class QueueManager {
    static getQueueStatus() {
        return {
            queueLength: transactionQueue.length,
            isProcessing: isProcessingTransaction,
            hasQueue: transactionQueue.length > 0
        };
    }

    static getAllQueuesStatus() {
        return {
            totalPendingTransactions: transactionQueue.length,
            isProcessing: isProcessingTransaction
        };
    }

    static cleanupQueues(roomId = null) {
        // We do not silently drop financial transactions on cleanup!
        // The background queue must finish pending admin transactions regardless of room shutdowns.
        console.log(`🧹 Transaction queue persists to preserve financial sync. Remaining: ${transactionQueue.length}`);
    }

    // Fire and forget function to add transaction payloads
    static addTransactionToQueue(transactionData) {
        transactionQueue.push(transactionData);

        // Process the queue if it's not already being processed
        if (!isProcessingTransaction) {
            this.processTransactionQueue();
        }
    }

    // Queue processing function
    static async processTransactionQueue() {
        if (isProcessingTransaction || transactionQueue.length === 0) {
            return;
        }

        isProcessingTransaction = true;

        try {
            while (transactionQueue.length > 0) {
                const txData = transactionQueue.shift();
                
                try {
                    // Add timeout to prevent stuck transactions (30 seconds)
                    const timeoutPromise = new Promise((_, reject) => {
                        setTimeout(() => reject(new Error('Transaction processing timeout')), 30000);
                    });

                    await Promise.race([
                        Sys.Helper.Poker.Transaction(txData),
                        timeoutPromise
                    ]);

                } catch (error) {
                    console.error(`❌ Background Transaction Queue Error:`, error);
                    // Critical: if a financial transaction fails, we DO NOT halt the queue
                    // other transactions still need to process.
                }
            }
        } finally {
            isProcessingTransaction = false;
        }
    }
}

module.exports = QueueManager;
